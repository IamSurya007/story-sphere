'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Heart } from 'lucide-react'
import { toggleChapterLike } from '@/app/actions/reader'

interface LikeButtonProps {
  chapterId: string
  initialLiked: boolean
  initialLikes: number
  signedIn: boolean
  /** Authors see the count but can't like their own chapter */
  isOwner: boolean
}

export function LikeButton({ chapterId, initialLiked, initialLikes, signedIn, isOwner }: LikeButtonProps) {
  const [liked, setLiked] = useState(initialLiked)
  const [likes, setLikes] = useState(initialLikes)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  const label = `${likes} ${likes === 1 ? 'like' : 'likes'}`

  if (isOwner) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-primary-500">
        <Heart size={16} /> {label}
      </span>
    )
  }

  if (!signedIn) {
    return (
      <Link href="/auth/signin" className="inline-flex items-center gap-1.5 text-sm text-primary-500 hover:text-accent-700">
        <Heart size={16} /> {label} · Sign in to like
      </Link>
    )
  }

  const onClick = () =>
    startTransition(async () => {
      setError('')
      // Update straight away; put it back if the server says no
      setLiked(!liked)
      setLikes(likes + (liked ? -1 : 1))
      const result = await toggleChapterLike(chapterId)
      if (result.error) {
        setLiked(liked)
        setLikes(likes)
        setError(result.error)
      } else {
        setLiked(!!result.liked)
        setLikes(result.likes ?? 0)
      }
    })

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        aria-pressed={liked}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
          liked ? 'border-rose-200 bg-rose-50 text-rose-600' : 'border-primary-200 bg-white text-primary-600 hover:bg-primary-50'
        }`}
      >
        <Heart size={16} className={liked ? 'fill-current' : ''} />
        {liked ? 'Liked' : 'Like'} · {likes}
      </button>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </span>
  )
}
