'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { BellPlus, BellRing, Loader2 } from 'lucide-react'
import { toggleFollow } from '@/app/actions/reader'

interface FollowButtonProps {
  storyId: string
  initialFollowing: boolean
  initialFollowers: number
  signedIn: boolean
}

export function FollowButton({ storyId, initialFollowing, initialFollowers, signedIn }: FollowButtonProps) {
  const [following, setFollowing] = useState(initialFollowing)
  const [followers, setFollowers] = useState(initialFollowers)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  const count = followers > 0 && (
    <span className="text-sm text-primary-500">
      {followers} {followers === 1 ? 'follower' : 'followers'}
    </span>
  )

  if (!signedIn) {
    return (
      <span className="inline-flex items-center gap-3">
        <Link
          href="/auth/signin"
          className="inline-flex items-center gap-2 rounded-lg border border-primary-200 bg-white px-4 py-2.5 font-medium text-primary-700 transition-colors hover:bg-primary-50"
        >
          <BellPlus size={16} />
          Sign in to follow
        </Link>
        {count}
      </span>
    )
  }

  const onClick = () =>
    startTransition(async () => {
      setError('')
      const result = await toggleFollow(storyId)
      if (result.error) {
        setError(result.error)
      } else {
        setFollowing(!!result.following)
        setFollowers(result.followers ?? 0)
      }
    })

  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        aria-pressed={following}
        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 font-medium transition-colors disabled:opacity-60 ${
          following
            ? 'border border-accent-200 bg-accent-50 text-accent-700 hover:bg-accent-100'
            : 'border border-primary-200 bg-white text-primary-700 hover:bg-primary-50'
        }`}
      >
        {pending ? <Loader2 size={16} className="animate-spin" /> : following ? <BellRing size={16} /> : <BellPlus size={16} />}
        {following ? 'Following' : 'Follow'}
      </button>
      {count}
      {error && <span className="text-sm text-red-600">{error}</span>}
    </span>
  )
}
