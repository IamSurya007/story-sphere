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
          A calm, private space for your thoughts, stories, and reflections.
          No likes, no comments, no pressure—just you and your words.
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
              View My Journal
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
            <h3 className="text-xl font-semibold text-primary-900">Private & Secure</h3>
            <p className="text-primary-600">
              Your stories are yours alone. Choose what to keep private and what to share anonymously.
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-xl font-semibold text-primary-900">No Distractions</h3>
            <p className="text-primary-600">
              A minimal, calm interface designed for reflection and self-expression, not engagement metrics.
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-xl font-semibold text-primary-900">Your Space</h3>
            <p className="text-primary-600">
              Write freely, organize with tags, and explore stories from others in the community feed.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

