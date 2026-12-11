import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, List } from 'lucide-react'
import { prisma } from '@/lib/db'
import { getReadableStory } from '@/lib/story-access'
import { StoryContent } from '@/components/story-content'
import { formatDistanceToNow } from 'date-fns'
import { isChapterLive, wordCount } from '@/lib/stories'
import { commentSelect, toCommentView } from '@/lib/reader'
import { LikeButton } from '@/components/reader/like-button'
import { ChapterComments } from '@/components/reader/chapter-comments'
import { AuthorNote } from '@/components/reader/author-note'
import { ReaderFrame } from '@/components/reader/reader-frame'
import { getSeriesBooks } from '@/lib/series'

export default async function ChapterReaderPage({
  params,
}: {
  params: { id: string; chapterId: string }
}) {
  // Fetch both at once (saves a database round trip); access is checked
  // below before anything from the chapter is used.
  const [readable, chapter] = await Promise.all([
    getReadableStory(params.id),
    prisma.chapter.findUnique({
      where: { id: params.chapterId },
      select: { id: true, storyId: true, title: true, content: true, publishedAt: true, authorNote: true },
    }),
  ])
  if (!readable) {
    notFound()
  }
  const { story, chapters, author, isOwner, viewerId } = readable

  // `chapters` only holds what this viewer may read, so drafts 404 for readers
  const index = chapters.findIndex((c) => c.id === params.chapterId)
  if (index === -1 || !chapter || chapter.storyId !== story.id) {
    notFound()
  }

  const isLive = isChapterLive(chapter)
  const [likes, liked, commentRows] = await Promise.all([
    prisma.chapterLike.count({ where: { chapterId: chapter.id } }),
    viewerId && !isOwner
      ? prisma.chapterLike.findUnique({ where: { userId_chapterId: { userId: viewerId, chapterId: chapter.id } } })
      : null,
    isLive
      ? prisma.chapterComment.findMany({
          where: { chapterId: chapter.id },
          orderBy: { createdAt: 'asc' },
          take: 500,
          select: commentSelect,
        })
      : [],
    // Remember where this reader is, and that they've seen the story's latest
    viewerId && !isOwner && isLive
      ? Promise.all([
          prisma.readingProgress.upsert({
            where: { userId_storyId: { userId: viewerId, storyId: story.id } },
            create: { userId: viewerId, storyId: story.id, chapterId: chapter.id },
            update: { chapterId: chapter.id },
          }),
          prisma.storyFollow.updateMany({
            where: { userId: viewerId, storyId: story.id },
            data: { lastSeenAt: new Date() },
          }),
        ]).catch(() => null) // never block reading on this
      : null,
  ])
  const comments = commentRows.map((row) => toCommentView(row, story, viewerId))
  const isLastChapter = index === chapters.length - 1
  const series = isLastChapter ? await getSeriesBooks(story, viewerId) : null

  const prev = chapters[index - 1]
  const next = chapters[index + 1]
  const minutes = Math.max(1, Math.round(wordCount(chapter.content) / 220))

  const navButton =
    'flex items-center gap-1 rounded-lg border border-primary-200 bg-white px-3 py-2 text-sm text-primary-700 transition-colors hover:bg-primary-50'

  const nav = (
    <nav className="flex items-center justify-between gap-2">
      {prev ? (
        <Link href={`/story/${story.id}/${prev.id}`} className={navButton}>
          <ChevronLeft size={16} />
          <span className="hidden sm:inline">Previous</span>
        </Link>
      ) : (
        <span />
      )}
      <Link href={`/story/${story.id}`} className={navButton}>
        <List size={16} />
        <span>Contents</span>
      </Link>
      {next ? (
        <Link href={`/story/${story.id}/${next.id}`} className={navButton}>
          <span className="hidden sm:inline">Next</span>
          <ChevronRight size={16} />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      {isOwner && !isChapterLive(chapter) && (
        <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          <span>
            {chapter.publishedAt
              ? `Scheduled preview: readers see this chapter ${formatDistanceToNow(chapter.publishedAt, { addSuffix: true })}.`
              : 'Draft preview: only you can see this chapter.'}
          </span>
          <Link href={`/write/${story.id}`} className="font-medium underline">
            Edit
          </Link>
        </div>
      )}

      <div className="mb-6">{nav}</div>

      <ReaderFrame>
      <article className="rounded-lg border border-primary-200 bg-white px-5 py-8 sm:px-10 sm:py-12">
        <header className="mb-8 border-b border-primary-100 pb-6 text-center">
          <Link href={`/story/${story.id}`} className="text-sm text-primary-500 hover:text-primary-800">
            {story.title}
            {author && ` · ${author.name || `@${author.handle}`}`}
          </Link>
          <p className="mt-3 text-xs uppercase tracking-widest text-primary-400">
            Chapter {index + 1} of {chapters.length}
          </p>
          <h1 className="mt-1 font-serif text-2xl text-primary-900 sm:text-3xl">{chapter.title}</h1>
          <p className="mt-2 text-xs text-primary-400">{minutes} min read</p>
        </header>

        <StoryContent html={chapter.content} />

        {chapter.authorNote && (
          <AuthorNote note={chapter.authorNote} byline={author ? author.name || `@${author.handle}` : null} />
        )}
      </article>
      </ReaderFrame>

      {isLive && (
        <div className="mt-4 flex justify-center">
          <LikeButton
            chapterId={chapter.id}
            initialLiked={!!liked}
            initialLikes={likes}
            signedIn={!!viewerId}
            isOwner={isOwner}
          />
        </div>
      )}

      <div className="mt-6">{nav}</div>

      {!next && (
        <p className="mt-8 text-center text-sm text-primary-500">
          {story.status === 'COMPLETED' ? 'The end.' : 'You’re all caught up. More chapters are on the way.'}
        </p>
      )}

      {!next && series?.next && (
        <div className="mt-4 text-center">
          <Link
            href={`/story/${series.next.id}`}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-accent-700"
          >
            Next in {series.title}: {series.next.title}
            <ChevronRight size={16} />
          </Link>
        </div>
      )}

      {isLive && <ChapterComments chapterId={chapter.id} initialComments={comments} signedIn={!!viewerId} />}
    </div>
  )
}
