import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { StoryCard } from '@/components/story-card'
import { publicStoryWhere, publishedChapterWhere } from '@/lib/stories'
import { describe } from '@/lib/seo'

export async function generateMetadata({ params }: { params: { handle: string } }): Promise<Metadata> {
  const handle = decodeURIComponent(params.handle).toLowerCase()
  const author = await prisma.user.findUnique({
    where: { handle },
    select: {
      name: true,
      handle: true,
      bio: true,
      // Count only stories the author attributed, never anonymous ones
      _count: { select: { stories: { where: { ...publicStoryWhere(), showAuthor: true } } } },
    },
  })
  if (!author) notFound()
  const name = author.name || `@${author.handle}`
  const count = author._count.stories
  const description = describe(
    author.bio || `${name} writes on StorySphere${count ? ` · ${count} ${count === 1 ? 'story' : 'stories'}` : ''}.`,
  )
  return {
    title: `${name} (@${author.handle})`,
    description,
    alternates: { canonical: `/u/${author.handle}` },
    // Profiles with nothing public yet stay out of search
    robots: count ? undefined : { index: false, follow: true },
    openGraph: { type: 'profile', title: name, description, url: `/u/${author.handle}`, username: author.handle ?? undefined },
    twitter: { card: 'summary', title: name, description },
  }
}

export default async function AuthorProfilePage({ params }: { params: { handle: string } }) {
  const handle = decodeURIComponent(params.handle).toLowerCase()

  const author = await prisma.user.findUnique({
    where: { handle },
    select: { id: true, name: true, handle: true, bio: true, image: true, createdAt: true },
  })
  if (!author) {
    notFound()
  }

  const session = await getServerSession(authOptions)
  const isOwner = session?.user?.id === author.id

  // Only stories the author chose to attribute. Anonymous public stories
  // must never be linked back to the author here.
  const stories = await prisma.story.findMany({
    where: { ...publicStoryWhere(), userId: author.id, showAuthor: true },
    orderBy: { updatedAt: 'desc' },
    include: {
      _count: { select: { chapters: { where: publishedChapterWhere() } } },
    },
  })

  const displayName = author.name || `@${author.handle}`

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <header className="mb-10 flex flex-col gap-5 border-b border-primary-200 pb-8 sm:flex-row sm:items-center">
        {author.image ? (
          <Image src={author.image} alt="" width={80} height={80} className="h-20 w-20 rounded-full object-cover" />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-accent-100 font-serif text-3xl text-accent-700">
            {displayName.replace('@', '').charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-3xl text-primary-900 sm:text-4xl">{displayName}</h1>
          <p className="text-sm text-primary-500">@{author.handle}</p>
          {author.bio && <p className="mt-3 whitespace-pre-line leading-relaxed text-primary-700">{author.bio}</p>}
        </div>
        {isOwner && (
          <Link
            href="/settings/profile"
            className="self-start rounded-lg border border-primary-300 px-4 py-2 text-sm text-primary-700 transition-colors hover:bg-primary-50"
          >
            Edit profile
          </Link>
        )}
      </header>

      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-primary-500">
        Stories ({stories.length})
      </h2>

      {stories.length === 0 ? (
        <p className="py-12 text-center text-primary-600">
          {isOwner
            ? 'No published stories yet. Publish a chapter of a public story with "Show my name" turned on, and it appears here.'
            : `${displayName} hasn't published any stories yet.`}
        </p>
      ) : (
        <div className="space-y-4">
          {stories.map((story) => (
            <StoryCard
              key={story.id}
              story={story}
              showAuthor={false}
              publishedChapters={story._count.chapters}
            />
          ))}
        </div>
      )}
    </div>
  )
}
