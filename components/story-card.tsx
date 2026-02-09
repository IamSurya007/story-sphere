import Link from 'next/link'
import Image from 'next/image'
import type { Story } from '@prisma/client'
import { formatDistanceToNow } from 'date-fns'

const getPreviewText = (html: string) => {
  const text = html.replace(/<[^>]+>/g, '').trim()
  if (text.length <= 200) {
    return text
  }
  return `${text.slice(0, 200)}…`
}

interface StoryCardProps {
  story: Story
  showAuthor?: boolean
}

export function StoryCard({ story, showAuthor = true }: StoryCardProps) {
  return (
    <Link
      href={`/story/${story.id}`}
      className="block rounded-lg border border-primary-200 bg-white p-6 transition-shadow hover:shadow-lg"
    >
      <div className="mb-3 flex items-start justify-between">
        <h2 className="text-2xl font-serif text-primary-900">{story.title}</h2>
        <span className="ml-4 whitespace-nowrap text-sm text-primary-500">
          {formatDistanceToNow(new Date(story.createdAt), { addSuffix: true })}
        </span>
      </div>

      <p className="mb-4 line-clamp-3 leading-relaxed text-primary-700">
        {getPreviewText(story.content)}
      </p>

      {story.imageUrls.length > 0 && (
        <div className="mb-4">
          <Image
            src={story.imageUrls[0]}
            alt={story.title}
            width={400}
            height={200}
            className="h-48 w-full rounded-lg object-cover"
          />
        </div>
      )}

      {story.tags.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {story.tags.map((tag) => (
            <span
              key={tag}
              className="rounded bg-primary-100 px-2 py-1 text-xs text-primary-600"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-sm text-primary-500">
        <span>{story.visibility === 'PUBLIC' ? 'Public' : 'Private'}</span>
        {showAuthor && <span className="text-primary-400">Anonymous</span>}
      </div>
    </Link>
  )
}

