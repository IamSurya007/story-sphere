import { getServerSession } from 'next-auth'
import type { Prisma } from '@prisma/client'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { StoryCard } from '@/components/story-card'
import Link from 'next/link'
import { GENRES, LANGUAGES, publicStoryWhere, publishedChapterWhere } from '@/lib/stories'

export const metadata = {
  title: 'Discover stories',
  description: 'Browse serial fiction on StorySphere by genre, language and tag, and read it chapter by chapter.',
  alternates: { canonical: '/stories' },
}

type SearchParams = { tag?: string; search?: string; genre?: string; lang?: string }

export default async function PublicStoriesPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getServerSession(authOptions)

  const filters: Prisma.StoryWhereInput[] = [publicStoryWhere()]

  if (searchParams.tag) {
    filters.push({ tags: { has: searchParams.tag } })
  }
  if (searchParams.genre) {
    filters.push({ genre: searchParams.genre })
  }
  if (searchParams.lang) {
    filters.push({ language: searchParams.lang })
  }
  if (searchParams.search) {
    const contains = { contains: searchParams.search, mode: 'insensitive' as const }
    // Search published text only; Story.content also contains drafts
    filters.push({
      OR: [
        { title: contains },
        { synopsis: contains },
        { chapters: { some: { ...publishedChapterWhere(), content: contains } } },
      ],
    })
  }

  const stories = await prisma.story.findMany({
    where: { AND: filters },
    orderBy: { updatedAt: 'desc' },
    take: 50,
    include: {
      user: { select: { name: true, handle: true } },
      chapters: {
        where: publishedChapterWhere(),
        orderBy: { order: 'asc' },
        take: 1,
        select: { content: true },
      },
      _count: { select: { chapters: { where: publishedChapterWhere() } } },
    },
  })

  const allTags = Array.from(new Set(stories.flatMap((story) => story.tags))).sort()

  // Build a filter URL that keeps the other active filters
  const hrefWith = (changes: Partial<SearchParams>) => {
    const params = new URLSearchParams()
    const merged = { ...searchParams, ...changes }
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value)
    }
    const qs = params.toString()
    return qs ? `/stories?${qs}` : '/stories'
  }

  const selectClass =
    'rounded-lg border border-primary-300 bg-white px-3 py-2 text-sm text-primary-800 outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-500'

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="mb-6 sm:mb-8">
        <h1 className="mb-2 font-serif text-3xl text-primary-900 sm:text-4xl">Discover stories</h1>
        <p className="text-primary-600">Serial fiction and stories from writers in the community</p>
      </div>

      {/* Search and Filter */}
      <div className="mb-8 space-y-4">
        <form method="GET" className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
          <input
            type="text"
            name="search"
            defaultValue={searchParams.search}
            placeholder="Search titles, synopses, chapters…"
            className="flex-1 rounded-lg border border-primary-300 bg-white px-4 py-2 text-primary-900 outline-none placeholder:text-primary-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500"
          />
          <select name="genre" defaultValue={searchParams.genre ?? ''} className={selectClass} aria-label="Genre">
            <option value="">All genres</option>
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select name="lang" defaultValue={searchParams.lang ?? ''} className={selectClass} aria-label="Language">
            <option value="">All languages</option>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
          {searchParams.tag && <input type="hidden" name="tag" value={searchParams.tag} />}
          <button
            type="submit"
            className="rounded-lg bg-primary-100 px-6 py-2 text-primary-700 transition-colors hover:bg-primary-200"
          >
            Search
          </button>
        </form>

        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Link
              href={hrefWith({ tag: undefined })}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                !searchParams.tag ? 'bg-accent-600 text-white' : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
              }`}
            >
              All
            </Link>
            {allTags.map((tag) => (
              <Link
                key={tag}
                href={hrefWith({ tag })}
                className={`rounded-full px-3 py-1 text-sm transition-colors ${
                  searchParams.tag === tag
                    ? 'bg-primary-700 text-white'
                    : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
                }`}
              >
                {tag}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Stories List */}
      {stories.length === 0 ? (
        <div className="py-16 text-center">
          <p className="mb-4 text-lg text-primary-600">
            {searchParams.search || searchParams.tag || searchParams.genre || searchParams.lang
              ? 'No stories found matching your criteria'
              : 'No published stories yet. Be the first to share!'}
          </p>
          {session && (
            <Link
              href="/write"
              className="inline-block rounded-lg bg-accent-600 px-6 py-3 font-medium text-white shadow-sm transition-colors hover:bg-accent-700"
            >
              Write a Story
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {stories.map((story) => (
            <StoryCard
              key={story.id}
              story={story}
              author={story.showAuthor ? story.user : null}
              publishedChapters={story._count.chapters}
              previewHtml={story.chapters[0]?.content}
            />
          ))}
        </div>
      )}
    </div>
  )
}
