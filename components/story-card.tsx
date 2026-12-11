import Link from 'next/link'
import Image from 'next/image'
import type { Story } from '@prisma/client'
import { formatDistanceToNow } from 'date-fns'
import { previewText, ratingLabel, statusLabel, languageLabel } from '@/lib/stories'

interface StoryCardProps {
  story: Story
  /** Shown as "by …" when the story is attributed. null → anonymous. */
  author?: { name: string | null; handle: string | null } | null
  /** Show the anonymous/attributed line at all (off on the owner's own list). */
  showAuthor?: boolean
  /** Show the Public/Private badge (only useful on the owner's own list). */
  showVisibility?: boolean
  /** Number of chapters readers can see; omitted on the owner's own list. */
  publishedChapters?: number
  /**
   * Preview text when there is no synopsis. Public pages must pass published
   * chapter text only: story.content also contains drafts.
   */
  previewHtml?: string | null
}

export function StoryCard({
  story,
  author = null,
  showAuthor = true,
  showVisibility = false,
  publishedChapters,
  previewHtml,
}: StoryCardProps) {
  const preview = previewText(story.synopsis || previewHtml)
  const cover = story.coverImageUrl || story.imageUrls[0]

  return (
    <Link
      href={`/story/${story.id}`}
      className="flex gap-4 rounded-lg border border-primary-200 bg-white p-5 transition-shadow hover:shadow-lg sm:p-6"
    >
      {cover && (
        <div className="relative hidden h-36 w-24 shrink-0 overflow-hidden rounded-md bg-primary-100 sm:block">
          <Image src={cover} alt="" fill sizes="96px" className="object-cover" />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-start justify-between gap-4">
          <h2 className="font-serif text-xl text-primary-900 sm:text-2xl">{story.title}</h2>
          <span className="whitespace-nowrap text-xs text-primary-500 sm:text-sm">
            {formatDistanceToNow(new Date(story.updatedAt), { addSuffix: true })}
          </span>
        </div>

        {showAuthor && (
          <p className="mb-2 text-sm text-primary-500">
            {author ? `by ${author.name || `@${author.handle}`}` : 'Anonymous'}
          </p>
        )}

        <div className="mb-3 flex flex-wrap gap-1.5 text-xs">
          {story.genre && <span className="rounded bg-accent-50 px-2 py-0.5 text-accent-700">{story.genre}</span>}
          <span className="rounded bg-primary-100 px-2 py-0.5 text-primary-600">{statusLabel(story.status)}</span>
          {story.language !== 'en' && (
            <span className="rounded bg-primary-100 px-2 py-0.5 text-primary-600">{languageLabel(story.language)}</span>
          )}
          {story.contentRating !== 'GENERAL' && (
            <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-700">{ratingLabel(story.contentRating)}</span>
          )}
          {publishedChapters !== undefined && (
            <span className="rounded bg-primary-100 px-2 py-0.5 text-primary-600">
              {publishedChapters} {publishedChapters === 1 ? 'chapter' : 'chapters'}
            </span>
          )}
        </div>

        {preview && <p className="mb-3 line-clamp-3 leading-relaxed text-primary-700">{preview}</p>}

        <div className="flex flex-wrap items-center gap-2">
          {story.tags.map((tag) => (
            <span key={tag} className="rounded bg-primary-50 px-2 py-0.5 text-xs text-primary-500">
              #{tag.replace(/^#+/, '')}
            </span>
          ))}
          {showVisibility && (
            <span className="ml-auto text-xs text-primary-500">
              {story.visibility === 'PUBLIC' ? 'Public' : 'Private'}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
