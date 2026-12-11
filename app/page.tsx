import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export default async function HomePage() {
  const session = await getServerSession(authOptions)

  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <div className="space-y-8 text-center">
        <h1 className="mb-4 text-6xl font-serif text-primary-900">
          StorySphere
        </h1>
        <p className="mx-auto max-w-2xl text-xl leading-relaxed text-primary-700">
          A home for storytellers. Draft your serial chapter by chapter, publish
          when it&apos;s ready, and build a following of readers.
        </p>

        {session ? (
          <div className="flex flex-col items-center justify-center gap-4 pt-8 sm:flex-row">
            <Link
              href="/write"
              className="rounded-lg bg-accent-600 px-8 py-4 text-lg font-medium text-white shadow-sm transition-colors hover:bg-accent-700"
            >
              Start Writing
            </Link>
            <Link
              href="/me"
              className="rounded-lg border-2 border-primary-300 px-8 py-4 text-lg font-medium text-primary-700 transition-colors hover:bg-primary-50"
            >
              My Stories
            </Link>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-4 pt-8 sm:flex-row">
            <Link
              href="/auth/signup"
              className="rounded-lg bg-accent-600 px-8 py-4 text-lg font-medium text-white shadow-sm transition-colors hover:bg-accent-700"
            >
              Get Started
            </Link>
            <Link
              href="/auth/signin"
              className="rounded-lg border-2 border-primary-300 px-8 py-4 text-lg text-primary-700 transition-colors hover:bg-primary-50"
            >
              Sign In
            </Link>
          </div>
        )}

        <div className="mt-16 grid gap-8 border-t border-primary-200 pt-16 md:grid-cols-3">
          <div className="space-y-3">
            <h3 className="text-xl font-semibold text-primary-900">Write in chapters</h3>
            <p className="text-primary-600">
              Drafts stay private until you publish them. Every chapter keeps its revision history.
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-xl font-semibold text-primary-900">Your name, or none</h3>
            <p className="text-primary-600">
              Publish under your author profile, or share a story anonymously. It&apos;s your call, story by story.
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-xl font-semibold text-primary-900">Find readers</h3>
            <p className="text-primary-600">
              Readers discover stories by genre, language and tags, and read them chapter by chapter.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

