import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { BookOpen } from 'lucide-react'
import { getReadableStory } from '@/lib/story-access'
import { prisma } from '@/lib/db'
import { FollowButton } from '@/components/reader/follow-button'
import { StoryCover } from '@/components/story-cover'
import { getSeriesBooks } from '@/lib/series'
import { chapterState, isChapterLive, languageLabel, ratingLabel, statusLabel } from '@/lib/stories'
import { describe, siteUrl } from '@/lib/seo'

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const readable = await getReadableStory(params.id)
  // notFound() here also makes the response a real 404 for hidden stories
  if (!readable) notFound()
  const { story, chapters, author } = readable
  const live = chapters.filter((c) => isChapterLive(c))
  const isPublic = story.visibility === 'PUBLIC' && live.length > 0

  // Fall back to the opening of chapter 1, published text only
  let blurb = story.synopsis
  if (!blurb && live[0]) {
    const first = await prisma.chapter.findUnique({ where: { id: live[0].id }, select: { content: true } })
    blurb = first?.content ?? null
  }
  const byline = author ? `by ${author.name || `@${author.handle}`}` : 'shared anonymously'
  const facts = [story.genre ? `A ${story.genre.toLowerCase()} serial` : 'A serial', byline, `${live.length} ${live.length === 1 ? 'chapter' : 'chapters'}`].join(' · ')
  const description = blurb ? describe(`${describe(blurb, 120)} ${facts}.`, 200) : `${facts}.`
  const image = { url: `/og/story/${story.id}`, width: 1200, height: 630, alt: story.title }

  return {
    title: story.title,
    description,
    alternates: { canonical: `/story/${story.id}` },
    // Owners can preview private or unpublished stories; keep those out of search
    robots: isPublic ? undefined : { index: false, follow: false },
    authors: author ? [{ name: author.name || `@${author.handle}`, url: author.handle ? `/u/${author.handle}` : undefined }] : undefined,
    openGraph: {
      type: 'book',
      title: story.title,
      description,
      url: `/story/${story.id}`,
      images: isPublic ? [image] : undefined,
      authors: author?.handle ? [`${siteUrl()}/u/${author.handle}`] : undefined,
      tags: story.tags,
    },
    twitter: { card: 'summary_large_image', title: story.title, description, images: isPublic ? [image.url] : undefined },
  }
}

export default async function StoryDetailPage({ params }: { params: { id: string } }) {
  const readable = await getReadableStory(params.id)
  if (!readable) {
    notFound()
  }
  const { story, chapters, author, isOwner, viewerId } = readable

  const [followers, follow, progress, series] = await Promise.all([
    prisma.storyFollow.count({ where: { storyId: story.id } }),
    viewerId && !isOwner
      ? prisma.storyFollow.findUnique({ where: { userId_storyId: { userId: viewerId, storyId: story.id } } })
      : null,
    viewerId && !isOwner
      ? prisma.readingProgress.findUnique({ where: { userId_storyId: { userId: viewerId, storyId: story.id } } })
      : null,
    getSeriesBooks(story, viewerId),
  ])
  // "Continue reading" picks up after the last chapter this reader opened
  const readIndex = progress ? chapters.findIndex((c) => c.id === progress.chapterId) : -1
  const continueChapter = readIndex === -1 ? null : chapters[readIndex + 1] ?? chapters[readIndex]

  const firstChapter = chapters[0]
  const publishedCount = chapters.filter((c) => isChapterLive(c)).length
  // Only chapters already live count as an update (owners also see scheduled ones)
  const lastUpdate = chapters.reduce<Date>(
    (latest, c) => (isChapterLive(c) && c.publishedAt! > latest ? c.publishedAt! : latest),
    story.createdAt,
  )

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-12">
      <article className="rounded-lg border border-primary-200 bg-white p-5 sm:p-8">
        {isOwner && (
          <div className="mb-6 flex flex-wrap items-center gap-2 rounded-lg bg-primary-50 px-3 py-2 text-sm">
            <span
              className={`rounded-full px-3 py-0.5 text-xs ${
                story.visibility === 'PUBLIC' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {story.visibility === 'PUBLIC' ? 'Public' : 'Private'}
            </span>
            <span className="text-primary-600">
              {publishedCount} of {chapters.length} chapters published
              {story.visibility === 'PUBLIC' && !story.showAuthor && ' · shared anonymously'}
            </span>
            <Link
              href={`/write/${story.id}`}
              className="ml-auto rounded bg-white px-3 py-1 text-primary-700 shadow-sm transition-colors hover:bg-primary-100"
            >
              Edit
            </Link>
          </div>
        )}

        <header className="mb-8 flex flex-col gap-6 sm:flex-row">
          <StoryCover
            title={story.title}
            url={story.coverImageUrl}
            className="mx-auto h-60 w-40 sm:mx-0"
            sizes={160}
            priority
          />
          <div className="min-w-0 flex-1">
            {series && (
              <p className="mb-1 text-sm font-medium uppercase tracking-wider text-accent-700">
                Book {series.current.seriesOrder ?? series.position} of {series.title}
              </p>
            )}
            <h1 className="mb-2 font-serif text-3xl text-primary-900 sm:text-4xl">{story.title}</h1>
            <p className="mb-4 text-primary-600">
              {author ? (
                author.handle ? (
                  <>
                    by{' '}
                    <Link href={`/u/${author.handle}`} className="font-medium text-accent-700 hover:underline">
                      {author.name || `@${author.handle}`}
                    </Link>
                  </>
                ) : (
                  <>by {author.name}</>
                )
              ) : (
                'Shared anonymously'
              )}
            </p>

            <div className="mb-4 flex flex-wrap gap-1.5 text-xs">
              {story.genre && <span className="rounded bg-accent-50 px-2 py-0.5 text-accent-700">{story.genre}</span>}
              <span className="rounded bg-primary-100 px-2 py-0.5 text-primary-600">{statusLabel(story.status)}</span>
              <span className="rounded bg-primary-100 px-2 py-0.5 text-primary-600">{languageLabel(story.language)}</span>
              {story.contentRating !== 'GENERAL' && (
                <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-700">{ratingLabel(story.contentRating)}</span>
              )}
              <span className="rounded bg-primary-100 px-2 py-0.5 text-primary-600">
                Updated {formatDistanceToNow(lastUpdate, { addSuffix: true })}
              </span>
            </div>

            {story.tags.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {story.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/stories?tag=${encodeURIComponent(tag)}`}
                    className="text-sm text-primary-500 transition-colors hover:text-primary-800"
                  >
                    #{tag.replace(/^#+/, '')}
                  </Link>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {firstChapter && (
                <Link
                  href={`/story/${story.id}/${(continueChapter ?? firstChapter).id}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-accent-600 px-5 py-2.5 font-medium text-white shadow-sm transition-colors hover:bg-accent-700"
                >
                  <BookOpen size={16} />
                  {continueChapter ? `Continue: ${continueChapter.title}` : 'Start reading'}
                </Link>
              )}
              {isOwner ? (
                followers > 0 && (
                  <span className="text-sm text-primary-500">
                    {followers} {followers === 1 ? 'follower' : 'followers'}
                  </span>
                )
              ) : (
                story.visibility === 'PUBLIC' && (
                  <FollowButton
                    storyId={story.id}
                    initialFollowing={!!follow}
                    initialFollowers={followers}
                    signedIn={!!viewerId}
                  />
                )
              )}
            </div>
          </div>
        </header>

        {series && series.books.length > 1 && (
          <section className="mb-8 rounded-lg border border-primary-200 bg-primary-50/50 p-4">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary-500">{series.title}</h2>
            <ol className="space-y-1">
              {series.books.map((book, i) => (
                <li key={book.id} className="flex items-baseline gap-2 text-sm">
                  <span className="w-14 shrink-0 text-primary-400">Book {book.seriesOrder ?? i + 1}</span>
                  {book.id === story.id ? (
                    <span className="font-medium text-primary-900">{book.title} (this book)</span>
                  ) : (
                    <Link href={`/story/${book.id}`} className="text-accent-700 hover:underline">
                      {book.title}
                    </Link>
                  )}
                  {isOwner && book.visibility === 'PRIVATE' && <span className="text-xs text-primary-400">· private</span>}
                </li>
              ))}
            </ol>
          </section>
        )}

        {story.synopsis && (
          <section className="mb-8">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary-500">Synopsis</h2>
            <p className="whitespace-pre-line leading-relaxed text-primary-800">{story.synopsis}</p>
          </section>
        )}

        {story.imageUrls.length > 0 && (
          <div className="mb-8 space-y-4">
            {story.imageUrls.map((url, index) => (
              <Image
                key={index}
                src={url}
                alt={`${story.title} - Image ${index + 1}`}
                width={800}
                height={400}
                className="h-auto w-full rounded-lg"
              />
            ))}
          </div>
        )}

        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary-500">
            Chapters ({chapters.length})
          </h2>
          {chapters.length === 0 ? (
            <p className="text-primary-600">No chapters yet.</p>
          ) : (
            <ol className="divide-y divide-primary-100 rounded-lg border border-primary-200">
              {chapters.map((chapter, index) => (
                <li key={chapter.id}>
                  <Link
                    href={`/story/${story.id}/${chapter.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-primary-50"
                  >
                    <span className="w-6 text-right text-sm tabular-nums text-primary-400">{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-primary-900">{chapter.title}</span>
                    {chapterState(chapter) === 'published' ? (
                      <span className="whitespace-nowrap text-xs text-primary-400">
                        {formatDistanceToNow(chapter.publishedAt!, { addSuffix: true })}
                      </span>
                    ) : chapterState(chapter) === 'scheduled' ? (
                      <span className="whitespace-nowrap rounded bg-sky-50 px-2 py-0.5 text-xs text-sky-700">
                        Scheduled · {formatDistanceToNow(chapter.publishedAt!, { addSuffix: true })}
                      </span>
                    ) : (
                      <span className="rounded bg-amber-50 px-2 py-0.5 text-xs text-amber-700">Draft</span>
                    )}
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="mt-8 border-t border-primary-200 pt-6 text-right">
          <Link
            href={isOwner ? '/me' : '/stories'}
            className="text-primary-600 transition-colors hover:text-primary-900"
          >
            ← Back
          </Link>
        </div>
      </article>
    </div>
  )
}
