import { cache } from 'react'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { isChapterLive } from '@/lib/stories'

/**
 * Loads a story for reading, with the chapters this viewer may see:
 * the owner sees every chapter (drafts included), everyone else only
 * published chapters of PUBLIC stories. Returns null when the viewer
 * may not read the story at all.
 *
 * Cached per request, so a page and its generateMetadata share one lookup.
 */
export const getReadableStory = cache(async (storyId: string) => {
  const session = await getServerSession(authOptions)

  const story = await prisma.story.findUnique({
    where: { id: storyId },
    include: {
      user: { select: { id: true, name: true, handle: true } },
      chapters: {
        orderBy: { order: 'asc' },
        select: { id: true, title: true, order: true, publishedAt: true, updatedAt: true },
      },
    },
  })
  if (!story) return null

  const isOwner = session?.user?.id === story.userId
  if (!isOwner && story.visibility !== 'PUBLIC') return null

  const chapters = isOwner ? story.chapters : story.chapters.filter((c) => isChapterLive(c))
  if (!isOwner && chapters.length === 0) return null

  // Never reveal who wrote an anonymous story to other readers
  const author = story.showAuthor ? story.user : null

  return { story, chapters, author, isOwner, viewerId: session?.user?.id ?? null }
})
