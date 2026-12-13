import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { describe } from '@/lib/seo'
import { publicStoryWhere, publishedChapterWhere, statusLabel } from '@/lib/stories'

export const dynamic = 'force-dynamic'

// Details for a story's link-preview image. Only what any logged-out reader
// can already see; private or unpublished stories are a 404.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const story = await prisma.story.findFirst({
    where: { id: params.id, ...publicStoryWhere() },
    select: {
      title: true,
      synopsis: true,
      genre: true,
      status: true,
      coverImageUrl: true,
      showAuthor: true,
      user: { select: { name: true, handle: true } },
      chapters: { where: publishedChapterWhere(), orderBy: { order: 'asc' }, select: { content: true } },
    },
  })
  if (!story) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({
    title: story.title,
    byline: story.showAuthor
      ? `by ${story.user.name || (story.user.handle ? `@${story.user.handle}` : 'Anonymous')}`
      : 'Shared anonymously',
    genre: story.genre,
    chapters: story.chapters.length,
    status: statusLabel(story.status),
    blurb: describe(story.synopsis || story.chapters[0]?.content, 150),
    coverUrl: story.coverImageUrl,
  })
}
