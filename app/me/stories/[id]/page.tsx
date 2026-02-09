import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import Image from 'next/image'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'

export default async function MyStoryDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    redirect('/auth/signin')
  }

  const story = await prisma.story.findUnique({
    where: { id: params.id },
  })

  if (!story || story.userId !== session.user.id) {
    redirect('/me')
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <article className="rounded-lg border border-primary-200 bg-white p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm text-primary-500">
              {formatDistanceToNow(new Date(story.createdAt), { addSuffix: true })}
            </p>
            <h1 className="mt-2 text-4xl font-serif text-primary-900">{story.title}</h1>
          </div>
          <Link
            href={`/write/${story.id}`}
            className="rounded border border-primary-200 px-3 py-1 text-sm text-primary-700 transition-colors hover:bg-primary-50"
          >
            Edit
          </Link>
        </div>

        {story.tags.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            {story.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-primary-100 px-3 py-1 text-sm text-primary-600"
              >
                {tag}
              </span>
            ))}
          </div>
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

        <div
          className="prose prose-lg max-w-none dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: story.content }}
        />

        <div className="mt-8 flex items-center justify-between border-t border-primary-200 pt-6 text-sm text-primary-500">
          <span>{story.visibility === 'PUBLIC' ? 'Public (anonymous)' : 'Private'}</span>
          <Link
            href="/me"
            className="text-primary-600 transition-colors hover:text-primary-900"
          >
            ← Back to my stories
          </Link>
        </div>
      </article>
    </div>
  )
}

