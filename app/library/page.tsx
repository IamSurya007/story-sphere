import Link from 'next/link'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { formatDistanceToNow } from 'date-fns'
import { BookOpen, Library } from 'lucide-react'
import { authOptions } from '@/lib/auth'
import { getLibrary } from '@/lib/reader'
import { statusLabel } from '@/lib/stories'

export const metadata = { title: 'Library · StorySphere' }

export default async function LibraryPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect('/auth/signin')

  const { following, recentlyRead } = await getLibrary(session.user.id)
  const totalNew = following.reduce((n, f) => n + f.newCount, 0)

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <header className="mb-8">
        <h1 className="flex items-center gap-2 font-serif text-3xl text-primary-900">
          <Library size={26} /> Library
        </h1>
        <p className="mt-1 text-primary-600">
          {totalNew > 0
            ? `${totalNew} new ${totalNew === 1 ? 'chapter' : 'chapters'} in stories you follow.`
            : 'Stories you follow, and where you left off.'}
        </p>
      </header>

      <section className="mb-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary-500">
          Following ({following.length})
        </h2>
        {following.length === 0 ? (
          <div className="rounded-lg border border-dashed border-primary-200 px-6 py-10 text-center">
            <p className="text-primary-700">You aren&apos;t following any stories yet.</p>
            <p className="mt-1 text-sm text-primary-500">Follow a story to get its new chapters here.</p>
            <Link
              href="/stories"
              className="mt-4 inline-block rounded-lg bg-accent-600 px-4 py-2 text-sm font-medium text-white hover:bg-accent-700"
            >
              Discover stories
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {following.map((f) => (
              <li
                key={f.story.id}
                className={`flex gap-4 rounded-lg border bg-white p-4 ${
                  f.newCount > 0 ? 'border-accent-300 shadow-sm' : 'border-primary-200'
                }`}
              >
                <Link href={`/story/${f.story.id}`} className="relative h-24 w-16 shrink-0 overflow-hidden rounded bg-primary-100">
                  {f.story.coverImageUrl ? (
                    <Image src={f.story.coverImageUrl} alt="" fill sizes="64px" className="object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-primary-300">
                      <BookOpen size={20} />
                    </span>
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <Link href={`/story/${f.story.id}`} className="font-serif text-lg text-primary-900 hover:underline">
                      {f.story.title}
                    </Link>
                    {f.newCount > 0 && (
                      <span className="rounded-full bg-accent-600 px-2 py-0.5 text-xs font-semibold text-white">
                        {f.newCount} new
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-primary-500">
                    {f.author ? `by ${f.author.name || `@${f.author.handle}`} · ` : ''}
                    {f.chapterCount} {f.chapterCount === 1 ? 'chapter' : 'chapters'} · {statusLabel(f.story.status)}
                  </p>
                  <p className="mt-1 truncate text-sm text-primary-600">
                    Latest: {f.latest.title} · {formatDistanceToNow(f.latest.publishedAt!, { addSuffix: true })}
                  </p>
                  <Link
                    href={`/story/${f.story.id}/${f.continueChapter.id}`}
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-accent-700 hover:underline"
                  >
                    <BookOpen size={14} />
                    {f.caughtUp ? 'Caught up · re-read latest' : `Continue: ${f.continueChapter.title}`}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {recentlyRead.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary-500">Recently read</h2>
          <ul className="divide-y divide-primary-100 rounded-lg border border-primary-200 bg-white">
            {recentlyRead.map((p) => (
              <li key={p.storyId}>
                <Link
                  href={`/story/${p.story.id}/${p.chapter.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-primary-50"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-primary-900">{p.story.title}</span>
                    <span className="block truncate text-sm text-primary-500">{p.chapter.title}</span>
                  </span>
                  <span className="whitespace-nowrap text-xs text-primary-400">
                    {formatDistanceToNow(p.updatedAt, { addSuffix: true })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
