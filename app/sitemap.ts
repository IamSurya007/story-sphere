import type { MetadataRoute } from 'next'
import { prisma } from '@/lib/db'
import { siteUrl } from '@/lib/seo'
import { publicStoryWhere, publishedChapterWhere } from '@/lib/stories'

// Built on request so it never needs the database at build time
export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const stories = await prisma.story.findMany({
    where: publicStoryWhere(),
    select: {
      id: true,
      updatedAt: true,
      showAuthor: true,
      user: { select: { handle: true } },
      chapters: { where: publishedChapterWhere(), orderBy: { order: 'asc' }, select: { id: true, publishedAt: true } },
    },
  })

  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/stories`, changeFrequency: 'hourly', priority: 0.9 },
  ]

  // Only profiles of authors who put their name on a public story, so an
  // anonymous story never leads back to its writer
  const authors = new Map<string, Date>()

  for (const story of stories) {
    const lastChapter = story.chapters.reduce<Date>(
      (latest, c) => (c.publishedAt && c.publishedAt > latest ? c.publishedAt : latest),
      new Date(0),
    )
    entries.push({ url: `${base}/story/${story.id}`, lastModified: lastChapter, changeFrequency: 'weekly', priority: 0.8 })
    for (const chapter of story.chapters) {
      entries.push({
        url: `${base}/story/${story.id}/${chapter.id}`,
        lastModified: chapter.publishedAt ?? undefined,
        changeFrequency: 'monthly',
        priority: 0.6,
      })
    }
    const handle = story.showAuthor ? story.user.handle : null
    if (handle && (!authors.has(handle) || authors.get(handle)! < lastChapter)) authors.set(handle, lastChapter)
  }

  for (const [handle, lastModified] of Array.from(authors)) {
    entries.push({ url: `${base}/u/${handle}`, lastModified, changeFrequency: 'weekly', priority: 0.5 })
  }

  return entries
}
