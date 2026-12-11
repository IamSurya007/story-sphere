'use server'

import { prisma } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { revalidatePath } from 'next/cache'

// Helper to check session and story ownership
async function checkStoryOwnership(storyId: string) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    throw new Error('Unauthorized')
  }

  const story = await prisma.story.findUnique({
    where: { id: storyId },
  })

  if (!story || story.userId !== session.user.id) {
    throw new Error('Unauthorized')
  }

  return { session, story }
}

// Helper to check chapter ownership
async function checkChapterOwnership(chapterId: string) {
  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    include: { story: true },
  })

  if (!chapter) {
    throw new Error('Chapter not found')
  }

  const session = await getServerSession(authOptions)
  if (!session?.user?.id || chapter.story.userId !== session.user.id) {
    throw new Error('Unauthorized')
  }

  return { session, chapter, story: chapter.story }
}

// Helper to sync the parent Story's content with the concatenated chapters in order
async function syncStoryContent(storyId: string) {
  const chapters = await prisma.chapter.findMany({
    where: { storyId },
    orderBy: { order: 'asc' },
  })

  // Concatenate all chapters
  // Each chapter gets a Heading 2, followed by its content
  const concatenatedContent = chapters
    .map((c) => `<h2>${c.title}</h2>${c.content}`)
    .join('')

  await prisma.story.update({
    where: { id: storyId },
    data: {
      content: concatenatedContent,
    },
  })
}

// Action: Add Chapter
export async function addChapter(storyId: string, title: string) {
  try {
    await checkStoryOwnership(storyId)

    // Get max order
    const maxOrderChapter = await prisma.chapter.findFirst({
      where: { storyId },
      orderBy: { order: 'desc' },
    })

    const nextOrder = maxOrderChapter ? maxOrderChapter.order + 1 : 1

    const chapter = await prisma.chapter.create({
      data: {
        storyId,
        title,
        order: nextOrder,
        content: '<p></p>',
      },
    })

    await syncStoryContent(storyId)
    
    revalidatePath(`/write/${storyId}`)
    revalidatePath(`/story/${storyId}`)
    revalidatePath('/me')

    return { success: true, chapter }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to add chapter' }
  }
}

// Action: Update Chapter (autosave content or rename title)
export async function updateChapter(
  chapterId: string,
  data: {
    title?: string
    content?: string
    wordGoal?: number | null
    authorNote?: string | null
    /** Always snapshot the old content first, with this label (e.g. before Replace all) */
    snapshotLabel?: string
  }
) {
  try {
    const { chapter, story } = await checkChapterOwnership(chapterId)

    const updatedData: any = {}
    if (data.title !== undefined) updatedData.title = data.title
    if (data.content !== undefined) updatedData.content = data.content
    if (data.wordGoal !== undefined) {
      const goal = data.wordGoal === null ? null : Math.round(Number(data.wordGoal))
      if (goal !== null && (!Number.isFinite(goal) || goal < 1 || goal > 200000)) {
        return { error: 'Word goal must be between 1 and 200,000' }
      }
      updatedData.wordGoal = goal
    }
    if (data.authorNote !== undefined) {
      const note = data.authorNote?.trim() ?? ''
      if (note.length > 2000) {
        return { error: "Author's note must be under 2000 characters" }
      }
      updatedData.authorNote = note || null
    }

    // Revision snapshot logic if content is updated
    if (data.content !== undefined && data.content !== chapter.content) {
      // Find latest revision
      const latestRevision = await prisma.revision.findFirst({
        where: { chapterId },
        orderBy: { createdAt: 'desc' },
      })

      const twoMinutes = 2 * 60 * 1000
      const shouldCreateRevision =
        !!data.snapshotLabel ||
        !latestRevision ||
        Date.now() - new Date(latestRevision.createdAt).getTime() > twoMinutes

      if (shouldCreateRevision) {
        // Create revision of the OLD content before applying new one
        await prisma.revision.create({
          data: {
            chapterId,
            content: chapter.content,
            label: data.snapshotLabel?.slice(0, 100) || 'Auto-saved revision',
          },
        })
      }
    }

    const updatedChapter = await prisma.chapter.update({
      where: { id: chapterId },
      data: updatedData,
    })

    if (data.title !== undefined || data.content !== undefined) {
      await syncStoryContent(story.id)
    }

    revalidatePath(`/write/${story.id}`)
    revalidatePath(`/story/${story.id}`)
    revalidatePath('/me')

    return { success: true, chapter: updatedChapter }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to update chapter' }
  }
}

// Action: Reorder Chapters
export async function reorderChapters(storyId: string, chapterIds: string[]) {
  try {
    await checkStoryOwnership(storyId)

    // Update order for each chapter in a transaction
    await prisma.$transaction(
      chapterIds.map((id, index) =>
        prisma.chapter.update({
          where: { id },
          data: { order: index + 1 },
        })
      )
    )

    await syncStoryContent(storyId)

    revalidatePath(`/write/${storyId}`)
    revalidatePath(`/story/${storyId}`)
    revalidatePath('/me')

    return { success: true }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to reorder chapters' }
  }
}

// Action: Delete Chapter
export async function deleteChapter(chapterId: string) {
  try {
    const { chapter, story } = await checkChapterOwnership(chapterId)

    // Check count of chapters in story (must have at least one)
    const chapterCount = await prisma.chapter.count({
      where: { storyId: story.id },
    })

    if (chapterCount <= 1) {
      return { error: 'A story must have at least one chapter.' }
    }

    // Delete the chapter
    await prisma.chapter.delete({
      where: { id: chapterId },
    })

    // Re-index remaining chapters to close any ordering gaps
    const remainingChapters = await prisma.chapter.findMany({
      where: { storyId: story.id },
      orderBy: { order: 'asc' },
    })

    await prisma.$transaction(
      remainingChapters.map((c, index) =>
        prisma.chapter.update({
          where: { id: c.id },
          data: { order: index + 1 },
        })
      )
    )

    await syncStoryContent(story.id)

    revalidatePath(`/write/${story.id}`)
    revalidatePath(`/story/${story.id}`)
    revalidatePath('/me')

    return { success: true }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to delete chapter' }
  }
}

// Action: Get Chapter Revisions
export async function getChapterRevisions(chapterId: string) {
  try {
    await checkChapterOwnership(chapterId)

    const revisions = await prisma.revision.findMany({
      where: { chapterId },
      orderBy: { createdAt: 'desc' },
      take: 50, // Limit to last 50 snapshots
    })

    return { success: true, revisions }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to fetch revisions' }
  }
}

// Action: Restore Chapter Revision
export async function restoreChapterRevision(chapterId: string, revisionId: string) {
  try {
    const { chapter, story } = await checkChapterOwnership(chapterId)

    const revision = await prisma.revision.findUnique({
      where: { id: revisionId },
    })

    if (!revision || revision.chapterId !== chapterId) {
      return { error: 'Revision not found' }
    }

    // Create a revision snapshot of the CURRENT content before restoring
    await prisma.revision.create({
      data: {
        chapterId,
        content: chapter.content,
        label: 'Pre-restoration snapshot',
      },
    })

    // Update chapter to the restored content
    const restoredChapter = await prisma.chapter.update({
      where: { id: chapterId },
      data: {
        content: revision.content,
      },
    })

    await syncStoryContent(story.id)

    revalidatePath(`/write/${story.id}`)
    revalidatePath(`/story/${story.id}`)
    revalidatePath('/me')

    return { success: true, content: revision.content, chapter: restoredChapter }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to restore revision' }
  }
}

// Action: Publish / unpublish a chapter
export async function setChapterPublished(chapterId: string, published: boolean) {
  try {
    const { chapter, story } = await checkChapterOwnership(chapterId)

    const now = new Date()
    const alreadyLive = chapter.publishedAt && chapter.publishedAt <= now
    const updatedChapter = await prisma.chapter.update({
      where: { id: chapterId },
      data: {
        // Keep the original date of a chapter that is already live; a scheduled
        // chapter published early goes live now.
        publishedAt: published ? (alreadyLive ? chapter.publishedAt : now) : null,
      },
    })

    revalidatePath(`/write/${story.id}`)
    revalidatePath(`/story/${story.id}`, 'layout')
    revalidatePath('/stories')

    return { success: true, chapter: updatedChapter }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to update chapter' }
  }
}

const MAX_SCHEDULE_DAYS = 366

// Action: Schedule a chapter to go live at a future time (ISO string from the browser)
export async function scheduleChapter(chapterId: string, publishAt: string) {
  try {
    const { story } = await checkChapterOwnership(chapterId)

    const when = new Date(publishAt)
    if (Number.isNaN(when.getTime())) throw new Error('Pick a valid date and time')
    const now = Date.now()
    if (when.getTime() < now + 60_000) throw new Error('Pick a time at least a minute from now')
    if (when.getTime() > now + MAX_SCHEDULE_DAYS * 86_400_000) throw new Error('You can schedule up to a year ahead')

    const updatedChapter = await prisma.chapter.update({
      where: { id: chapterId },
      data: { publishedAt: when },
    })

    revalidatePath(`/write/${story.id}`)
    revalidatePath(`/story/${story.id}`, 'layout')

    return { success: true, chapter: updatedChapter }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to schedule chapter' }
  }
}
