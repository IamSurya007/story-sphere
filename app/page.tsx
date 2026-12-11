import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { formatDistanceToNow } from 'date-fns'
import {
  ArrowRight,
  BellRing,
  BookMarked,
  BookOpen,
  CalendarClock,
  Focus,
  History,
  Library,
  MessageCircle,
  NotebookPen,
  Type,
  UserRound,
} from 'lucide-react'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { previewText, publicStoryWhere, publishedChapterWhere } from '@/lib/stories'
import { StoryCover } from '@/components/story-cover'

// Stats look thin on a young platform, so they only appear past this many stories
const STATS_THRESHOLD = 20

const byline = (story: { showAuthor: boolean; user: { name: string | null; handle: string | null } }) =>
  story.showAuthor ? story.user.name || (story.user.handle ? `@${story.user.handle}` : 'Anonymous') : 'Anonymous'

const WRITER_TOOLS = [
  { icon: CalendarClock, title: 'Scheduled releases', text: 'Queue chapters for Sunday 9 AM. They go live on time, even while you sleep.' },
  { icon: NotebookPen, title: 'Story bible', text: 'Characters, places and notes beside the page, so names stay straight across chapters.' },
  { icon: Focus, title: 'Focus mode and goals', text: 'Hide everything but the words, and watch a word goal fill up as you write.' },
  { icon: History, title: 'Every draft kept', text: 'Autosave plus revision history, so a bad rename or a deleted scene is never final.' },
  { icon: Library, title: 'Series', text: 'Group books into a series. Readers finishing book one are sent straight to book two.' },
  { icon: UserRound, title: 'Your name, or none', text: 'Publish under your profile or anonymously, story by story.' },
]

const READER_FEATURES = [
  { icon: BellRing, title: 'New-chapter alerts', text: 'Follow a story and see the moment a chapter drops.' },
  { icon: BookMarked, title: 'Pick up where you left off', text: 'Your library remembers the next chapter for every story.' },
  { icon: Type, title: 'Read your way', text: 'Text size, serif or sans, and light, sepia or dark pages.' },
  { icon: MessageCircle, title: 'Talk to the author', text: 'Like chapters and leave comments the writer actually reads.' },
]

export default async function HomePage() {
  const now = new Date()
  const [session, featuredRows, freshChapters, storyCount, chapterCount, followCount] = await Promise.all([
    getServerSession(authOptions),
    // The story with the most followers, then the freshest
    prisma.story.findMany({
      where: publicStoryWhere(),
      orderBy: [{ followers: { _count: 'desc' } }, { updatedAt: 'desc' }],
      take: 1,
      include: {
        user: { select: { name: true, handle: true } },
        chapters: { where: publishedChapterWhere(), orderBy: { order: 'asc' }, select: { id: true, title: true, content: true } },
      },
    }),
    prisma.chapter.findMany({
      where: { publishedAt: { lte: now }, story: { visibility: 'PUBLIC' } },
      orderBy: { publishedAt: 'desc' },
      // Only each story's newest chapter, so one busy serial can't fill the row
      distinct: ['storyId'],
      take: 4,
      select: {
        id: true,
        title: true,
        publishedAt: true,
        story: {
          select: {
            id: true,
            title: true,
            coverImageUrl: true,
            genre: true,
            showAuthor: true,
            user: { select: { name: true, handle: true } },
          },
        },
      },
    }),
    prisma.story.count({ where: publicStoryWhere() }),
    prisma.chapter.count({ where: { publishedAt: { lte: now }, story: { visibility: 'PUBLIC' } } }),
    prisma.storyFollow.count(),
  ])

  const featured = featuredRows[0] ?? null
  const signedIn = !!session
  const showStats = storyCount >= STATS_THRESHOLD

  return (
    <div className="overflow-hidden">
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,theme(colors.accent.100),transparent_55%),radial-gradient(ellipse_at_bottom_left,#fdf2e9,transparent_50%)]"
        />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:pt-20 lg:grid-cols-[1.15fr_1fr] lg:pb-24">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent-200 bg-white/70 px-3 py-1 text-sm font-medium text-accent-700">
              <BookOpen size={14} /> Serial fiction, one chapter at a time
            </p>
            <h1 className="font-playfair text-4xl leading-[1.1] text-primary-900 sm:text-5xl lg:text-6xl">
              Write the story.
              <br />
              <span className="text-accent-700">Release it weekly.</span>
              <br />
              Gather the readers who wait for it.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-primary-600">
              StorySphere is a home for serial writers: draft in private, schedule your chapters, and build a
              following that gets notified the moment the next one lands.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href={signedIn ? '/write' : '/auth/signup'}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent-600 px-6 py-3.5 text-base font-medium text-white shadow-sm transition-colors hover:bg-accent-700"
              >
                {signedIn ? 'Start a new story' : 'Start writing, free'} <ArrowRight size={18} />
              </Link>
              <Link
                href={signedIn ? '/library' : '/stories'}
                className="inline-flex items-center justify-center rounded-lg border border-primary-300 bg-white/80 px-6 py-3.5 text-base font-medium text-primary-800 transition-colors hover:bg-white"
              >
                {signedIn ? 'Open your library' : 'Browse stories'}
              </Link>
            </div>
            {!signedIn && (
              <p className="mt-4 text-sm text-primary-500">
                Already writing here?{' '}
                <Link href="/auth/signin" className="font-medium text-accent-700 hover:underline">
                  Sign in
                </Link>
              </p>
            )}
          </div>

          {/* Featured story, as a reader would meet it */}
          {featured ? (
            <FeaturedStory story={featured} />
          ) : (
            <div className="rounded-2xl border border-dashed border-primary-300 bg-white/70 p-8 text-center text-primary-600">
              <p className="font-playfair text-2xl text-primary-900">The first shelf is empty.</p>
              <p className="mt-2">Publish a chapter and your story will be the one readers see here.</p>
            </div>
          )}
        </div>
      </section>

      {/* ── Live stats (only once there is enough to show) ─────── */}
      {showStats && (
        <section className="border-y border-primary-200 bg-white">
          <dl className="mx-auto grid max-w-4xl grid-cols-3 gap-4 px-4 py-8 text-center">
            {[
              { label: 'stories being told', value: storyCount },
              { label: 'chapters published', value: chapterCount },
              { label: 'stories followed', value: followCount },
            ].map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="text-sm text-primary-500">{s.label}</dt>
                <dd className="font-playfair text-3xl text-primary-900 sm:text-4xl">{s.value.toLocaleString('en-IN')}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* ── Fresh chapters ────────────────────────────────────── */}
      {freshChapters.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-playfair text-3xl text-primary-900">Just released</h2>
              <p className="mt-1 text-primary-600">The newest chapters across StorySphere.</p>
            </div>
            <Link href="/stories" className="hidden items-center gap-1 text-sm font-medium text-accent-700 hover:underline sm:flex">
              All stories <ArrowRight size={14} />
            </Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {freshChapters.map((ch) => (
              <li key={ch.id}>
                <Link
                  href={`/story/${ch.story.id}/${ch.id}`}
                  className="group flex h-full gap-3 rounded-xl border border-primary-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <StoryCover title={ch.story.title} url={ch.story.coverImageUrl} className="h-24 w-16" sizes={64} />
                  <div className="min-w-0">
                    <p className="text-xs text-primary-500">
                      {ch.publishedAt && formatDistanceToNow(ch.publishedAt, { addSuffix: true })}
                    </p>
                    <p className="mt-0.5 line-clamp-2 font-medium text-primary-900 group-hover:text-accent-700">{ch.title}</p>
                    <p className="mt-1 truncate text-sm text-primary-600">{ch.story.title}</p>
                    <p className="truncate text-xs text-primary-400">by {byline(ch.story)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/stories" className="mt-4 flex items-center gap-1 text-sm font-medium text-accent-700 hover:underline sm:hidden">
            All stories <ArrowRight size={14} />
          </Link>
        </section>
      )}

      {/* ── How it works ──────────────────────────────────────── */}
      <section className="bg-primary-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="font-playfair text-3xl">How a serial grows here</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {[
              { n: '01', title: 'Draft in private', text: 'Write chapters at your own pace. Nothing is public until you say so.' },
              { n: '02', title: 'Release on a rhythm', text: 'Publish now or schedule ahead. A steady weekly drop is what keeps readers returning.' },
              { n: '03', title: 'Hear from readers', text: 'Followers get alerts, then like and comment on each chapter as they catch up.' },
            ].map((step) => (
              <li key={step.n} className="border-t border-white/20 pt-4">
                <span className="font-playfair text-4xl text-accent-300">{step.n}</span>
                <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                <p className="mt-1 leading-relaxed text-primary-300">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Writer tools ──────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <p className="text-sm font-semibold uppercase tracking-wider text-accent-700">For writers</p>
        <h2 className="mt-1 font-playfair text-3xl text-primary-900">An editor built for chapters, not blog posts</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WRITER_TOOLS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-primary-200 bg-white p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-50 text-accent-700">
                <Icon size={20} />
              </span>
              <h3 className="mt-3 font-semibold text-primary-900">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-primary-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Reader features ───────────────────────────────────── */}
      <section className="bg-[#fbf7f0]">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-amber-700">For readers</p>
          <h2 className="mt-1 font-playfair text-3xl text-primary-900">Stories that come back to you</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {READER_FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title}>
                <Icon size={22} className="text-amber-700" />
                <h3 className="mt-2 font-semibold text-primary-900">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-primary-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Closing call ──────────────────────────────────────── */}
      <section className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h2 className="font-playfair text-3xl text-primary-900 sm:text-4xl">Chapter one is the hardest. Start it today.</h2>
        <p className="mx-auto mt-3 max-w-xl text-primary-600">
          Free to write, free to read. Your drafts stay yours until you choose to share them.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={signedIn ? '/write' : '/auth/signup'}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent-600 px-6 py-3.5 font-medium text-white shadow-sm hover:bg-accent-700"
          >
            {signedIn ? 'Start a new story' : 'Create your account'} <ArrowRight size={18} />
          </Link>
          <Link
            href="/stories"
            className="inline-flex items-center justify-center rounded-lg border border-primary-300 px-6 py-3.5 font-medium text-primary-800 hover:bg-primary-50"
          >
            Read something first
          </Link>
        </div>
      </section>
    </div>
  )
}

function FeaturedStory({
  story,
}: {
  story: {
    id: string
    title: string
    synopsis: string | null
    coverImageUrl: string | null
    genre: string | null
    showAuthor: boolean
    user: { name: string | null; handle: string | null }
    chapters: { id: string; title: string; content: string }[]
  }
}) {
  const first = story.chapters[0]
  const latest = story.chapters[story.chapters.length - 1]
  const excerpt = previewText(first?.content)

  return (
    <div className="relative mx-auto w-full max-w-md">
      {/* Stacked pages behind the card */}
      <div aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 rotate-2 rounded-2xl border border-primary-200 bg-white/60" />
      <div aria-hidden className="absolute inset-0 translate-x-1.5 translate-y-1.5 rotate-1 rounded-2xl border border-primary-200 bg-white/80" />

      <article className="relative rounded-2xl border border-primary-200 bg-white p-6 shadow-xl">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-accent-700">Featured serial</p>
        <div className="flex gap-4">
          <StoryCover title={story.title} url={story.coverImageUrl} className="h-32 w-[5.5rem]" sizes={88} priority />
          <div className="min-w-0">
            <h2 className="font-playfair text-2xl leading-tight text-primary-900">{story.title}</h2>
            <p className="mt-1 text-sm text-primary-500">by {byline(story)}</p>
            <p className="mt-2 flex flex-wrap gap-1.5 text-xs">
              {story.genre && <span className="rounded bg-accent-50 px-2 py-0.5 text-accent-700">{story.genre}</span>}
              <span className="rounded bg-primary-100 px-2 py-0.5 text-primary-600">
                {story.chapters.length} {story.chapters.length === 1 ? 'chapter' : 'chapters'}
              </span>
            </p>
          </div>
        </div>

        {excerpt && (
          <blockquote className="mt-5 border-l-2 border-accent-200 pl-4 font-serif text-[15px] italic leading-relaxed text-primary-700 line-clamp-4">
            {excerpt}
          </blockquote>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {first && (
            <Link
              href={`/story/${story.id}/${first.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-900 px-4 py-2 text-sm font-medium text-white hover:bg-primary-800"
            >
              Read chapter 1 <ArrowRight size={15} />
            </Link>
          )}
          {latest && latest.id !== first?.id && (
            <span className="truncate text-sm text-primary-500">Latest: {latest.title}</span>
          )}
        </div>
      </article>
    </div>
  )
}
