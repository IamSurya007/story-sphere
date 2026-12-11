import { prisma } from '@/lib/db'
import { publicStoryWhere } from '@/lib/stories'

/**
 * The books in a story's series that this viewer may see, in reading order.
 *
 * Privacy: readers only see series links on stories that show their author,
 * and only to other books that also show it. Otherwise a named Book 1 could
 * reveal who wrote an anonymous Book 2.
 */
export async function getSeriesBooks(
  story: { id: string; seriesId: string | null; showAuthor: boolean; userId: string },
  viewerId: string | null,
) {
  if (!story.seriesId) return null
  const isOwner = viewerId === story.userId
  if (!isOwner && !story.showAuthor) return null

  const series = await prisma.series.findUnique({
    where: { id: story.seriesId },
    select: {
      title: true,
      stories: {
        where: isOwner ? {} : { ...publicStoryWhere(), showAuthor: true },
        select: { id: true, title: true, seriesOrder: true, createdAt: true, visibility: true },
      },
    },
  })
  if (!series) return null

  // Numbered books first, by number; unnumbered ones after, oldest first
  const books = [...series.stories].sort(
    (a, b) =>
      (a.seriesOrder ?? Infinity) - (b.seriesOrder ?? Infinity) || a.createdAt.getTime() - b.createdAt.getTime(),
  )
  const index = books.findIndex((b) => b.id === story.id)
  if (index === -1) return null

  return {
    title: series.title,
    books,
    current: books[index],
    position: index + 1,
    next: books[index + 1] ?? null,
  }
}
