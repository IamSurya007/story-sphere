'use server'

import { getServerSession } from 'next-auth'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { isChapterLive } from '@/lib/stories'
import { COMMENT_MAX, commentSelect, requireReadableChapter, toCommentView } from '@/lib/reader'

const message = (error: unknown, fallback: string) =>
  error instanceof z.ZodError ? error.errors[0].message : error instanceof Error ? error.message : fallback

async function requireUser() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Sign in to do that')
  return session.user.id
}

// Action: Follow / unfollow a story
export async function toggleFollow(storyId: string) {
  try {
    const userId = await requireUser()
    const story = await prisma.story.findUnique({
      where: { id: storyId },
      select: { userId: true, visibility: true, chapters: { select: { publishedAt: true } } },
    })
    if (!story || story.visibility !== 'PUBLIC' || !story.chapters.some((c) => isChapterLive(c))) {
      throw new Error('Story not found')
    }
    if (story.userId === userId) throw new Error("You can't follow your own story")

    const existing = await prisma.storyFollow.findUnique({ where: { userId_storyId: { userId, storyId } } })
    if (existing) {
      await prisma.storyFollow.delete({ where: { id: existing.id } })
    } else {
      // Start "last seen" now, so only chapters released from here on count as new
      await prisma.storyFollow.create({ data: { userId, storyId } })
    }
    const followers = await prisma.storyFollow.count({ where: { storyId } })

    revalidatePath('/library')
    return { success: true, following: !existing, followers }
  } catch (error) {
    return { error: message(error, 'Could not update follow') }
  }
}

// Action: Like / unlike a chapter
export async function toggleChapterLike(chapterId: string) {
  try {
    const userId = await requireUser()
    const { isOwner } = await requireReadableChapter(chapterId, userId)
    if (isOwner) throw new Error("You can't like your own chapter")

    const existing = await prisma.chapterLike.findUnique({ where: { userId_chapterId: { userId, chapterId } } })
    if (existing) {
      await prisma.chapterLike.delete({ where: { id: existing.id } })
    } else {
      await prisma.chapterLike.create({ data: { userId, chapterId } })
    }
    const likes = await prisma.chapterLike.count({ where: { chapterId } })
    return { success: true, liked: !existing, likes }
  } catch (error) {
    return { error: message(error, 'Could not update like') }
  }
}

const bodySchema = z
  .string()
  .trim()
  .min(1, 'Write something first')
  .max(COMMENT_MAX, `Comments can be up to ${COMMENT_MAX} characters`)

// Action: Comment on a chapter, or reply to a comment
export async function addComment(chapterId: string, body: string, parentId?: string | null) {
  try {
    const userId = await requireUser()
    const { story } = await requireReadableChapter(chapterId, userId)
    const text = bodySchema.parse(body)

    // Simple flood guard: one comment every 10 seconds per reader
    const recent = await prisma.chapterComment.findFirst({
      where: { userId, createdAt: { gt: new Date(Date.now() - 10_000) } },
      select: { id: true },
    })
    if (recent) throw new Error('Please wait a few seconds before commenting again')

    // Replies stay one level deep: replying to a reply joins its thread
    let threadId: string | null = null
    if (parentId) {
      const parent = await prisma.chapterComment.findUnique({
        where: { id: parentId },
        select: { chapterId: true, parentId: true },
      })
      if (!parent || parent.chapterId !== chapterId) throw new Error('That comment no longer exists')
      threadId = parent.parentId ?? parentId
    }

    const row = await prisma.chapterComment.create({
      data: { chapterId, userId, body: text, parentId: threadId },
      select: commentSelect,
    })
    return { success: true, comment: toCommentView(row, story, userId) }
  } catch (error) {
    return { error: message(error, 'Could not post comment') }
  }
}

// Action: Delete a comment (its writer, or the story's author)
export async function deleteComment(commentId: string) {
  try {
    const userId = await requireUser()
    const comment = await prisma.chapterComment.findUnique({
      where: { id: commentId },
      select: { userId: true, chapter: { select: { story: { select: { userId: true } } } } },
    })
    if (!comment) throw new Error('That comment no longer exists')
    if (comment.userId !== userId && comment.chapter.story.userId !== userId) throw new Error('Unauthorized')

    await prisma.chapterComment.delete({ where: { id: commentId } }) // replies go with it
    return { success: true }
  } catch (error) {
    return { error: message(error, 'Could not delete comment') }
  }
}

// Action: Edit your own comment
export async function editComment(commentId: string, body: string) {
  try {
    const userId = await requireUser()
    const comment = await prisma.chapterComment.findUnique({
      where: { id: commentId },
      select: { userId: true, chapterId: true },
    })
    if (!comment) throw new Error('That comment no longer exists')
    if (comment.userId !== userId) throw new Error('You can only edit your own comments')
    const { story } = await requireReadableChapter(comment.chapterId, userId)

    const row = await prisma.chapterComment.update({
      where: { id: commentId },
      data: { body: bodySchema.parse(body) },
      select: commentSelect,
    })
    return { success: true, comment: toCommentView(row, story, userId) }
  } catch (error) {
    return { error: message(error, 'Could not save comment') }
  }
}
