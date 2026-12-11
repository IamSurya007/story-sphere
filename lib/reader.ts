import { prisma } from '@/lib/db'
import { isChapterLive } from '@/lib/stories'

// Server-only helpers for follows, the library and comments.

export const COMMENT_MAX = 2000

export interface CommentView {
  id: string
  body: string
  createdAt: Date
  parentId: string | null
  /** Display name; null when the author of an anonymous story is commenting */
  name: string | null
  handle: string | null
  isAuthor: boolean
  /** Changed after posting */
  edited: boolean
  /** Only the person who wrote it can edit */
  canEdit: boolean
  canDelete: boolean
}

type CommentRow = {
  id: string
  body: string
  createdAt: Date
  updatedAt: Date
  parentId: string | null
  userId: string
  user: { name: string | null; handle: string | null }
}

/**
 * How a comment is shown. The story's author is marked "Author"; if the
 * story is anonymous their name is never shown, so replying can't unmask them.
 */
export function toCommentView(
  row: CommentRow,
  story: { userId: string; showAuthor: boolean },
  viewerId: string | null,
): CommentView {
  const isAuthor = row.userId === story.userId
  const hide = isAuthor && !story.showAuthor
  return {
    id: row.id,
    body: row.body,
    createdAt: row.createdAt,
    parentId: row.parentId,
    name: hide ? null : row.user.name || (row.user.handle ? `@${row.user.handle}` : 'Reader'),
    handle: hide ? null : row.user.handle,
    isAuthor,
    edited: row.updatedAt.getTime() - row.createdAt.getTime() > 2000,
    canEdit: !!viewerId && viewerId === row.userId,
    // Commenters can delete their own; authors can remove any on their story
    canDelete: !!viewerId && (viewerId === row.userId || viewerId === story.userId),
  }
}

export const commentSelect = {
  id: true,
  body: true,
  createdAt: true,
  updatedAt: true,
  parentId: true,
  userId: true,
  user: { select: { name: true, handle: true } },
} as const

/**
 * A chapter a reader may interact with: live and in a PUBLIC story, or any
 * chapter of the viewer's own story. Throws otherwise.
 */
export async function requireReadableChapter(chapterId: string, viewerId: string | null) {
  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    select: {
      id: true,
      storyId: true,
      publishedAt: true,
      story: { select: { id: true, userId: true, visibility: true, showAuthor: true } },
    },
  })
  if (!chapter) throw new Error('Chapter not found')
  const isOwner = viewerId === chapter.story.userId
  if (!isOwner && (chapter.story.visibility !== 'PUBLIC' || !isChapterLive(chapter))) {
    throw new Error('Chapter not found')
  }
  return { chapter, story: chapter.story, isOwner }
}

/** Followed stories with what's new since the reader last looked */
export async function getLibrary(userId: string) {
  const now = new Date()
  const [follows, progress] = await Promise.all([
    prisma.storyFollow.findMany({
      where: { userId, story: { visibility: 'PUBLIC' } },
      orderBy: { createdAt: 'desc' },
      select: {
        lastSeenAt: true,
        story: {
          select: {
            id: true,
            title: true,
            coverImageUrl: true,
            status: true,
            showAuthor: true,
            user: { select: { name: true, handle: true } },
            chapters: {
              where: { publishedAt: { lte: now } },
              orderBy: { order: 'asc' },
              select: { id: true, title: true, publishedAt: true },
            },
          },
        },
      },
    }),
    prisma.readingProgress.findMany({
      where: { userId, story: { visibility: 'PUBLIC' } },
      orderBy: { updatedAt: 'desc' },
      take: 50,
      select: {
        storyId: true,
        updatedAt: true,
        chapter: { select: { id: true, title: true, order: true, publishedAt: true } },
        story: { select: { id: true, title: true } },
      },
    }),
  ])

  const progressByStory = new Map(progress.map((p) => [p.storyId, p]))

  const following = follows
    .filter((f) => f.story.chapters.length > 0)
    .map((f) => {
      const chapters = f.story.chapters
      const newChapters = chapters.filter((c) => c.publishedAt! > f.lastSeenAt)
      const read = progressByStory.get(f.story.id)
      const readIndex = read ? chapters.findIndex((c) => c.id === read.chapter.id) : -1
      // Continue with the next chapter after the last one read, else the first
      const next = readIndex === -1 ? chapters[0] : chapters[readIndex + 1] ?? chapters[readIndex]
      const latest = chapters.reduce((a, c) => (c.publishedAt! > a.publishedAt! ? c : a), chapters[0])
      return {
        story: f.story,
        author: f.story.showAuthor ? f.story.user : null,
        chapterCount: chapters.length,
        newCount: newChapters.length,
        latest,
        continueChapter: next,
        caughtUp: readIndex === chapters.length - 1,
      }
    })
    // Stories with new chapters first, then most recently updated
    .sort((a, b) => b.newCount - a.newCount || b.latest.publishedAt!.getTime() - a.latest.publishedAt!.getTime())

  const followedIds = new Set(follows.map((f) => f.story.id))
  const recentlyRead = progress
    .filter((p) => !followedIds.has(p.storyId) && isChapterLive(p.chapter))
    .slice(0, 10)

  return { following, recentlyRead }
}

/** Number of new live chapters across everything a reader follows */
export async function countNewChapters(userId: string) {
  const follows = await prisma.storyFollow.findMany({
    where: { userId, story: { visibility: 'PUBLIC' } },
    select: { storyId: true, lastSeenAt: true },
  })
  if (follows.length === 0) return 0
  const now = new Date()
  return prisma.chapter.count({
    where: {
      OR: follows.map((f) => ({ storyId: f.storyId, publishedAt: { gt: f.lastSeenAt, lte: now } })),
    },
  })
}
