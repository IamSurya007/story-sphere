'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { updateProfile } from '@/app/actions/profile'

interface ProfileFormProps {
  initial: { name: string; handle: string; bio: string }
}

export function ProfileForm({ initial }: ProfileFormProps) {
  const router = useRouter()
  const [name, setName] = useState(initial.name)
  const [handle, setHandle] = useState(initial.handle)
  const [bio, setBio] = useState(initial.bio)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedHandle, setSavedHandle] = useState(initial.handle)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    const fd = new FormData()
    fd.append('name', name)
    fd.append('handle', handle)
    fd.append('bio', bio)
    const result = await updateProfile(fd)
    setSaving(false)
    if (result.error) {
      setError(result.error)
    } else if (result.handle) {
      setSavedHandle(result.handle)
      setHandle(result.handle)
      router.refresh()
    }
  }

  const inputClass =
    'w-full rounded-lg border border-primary-300 bg-white px-4 py-2 text-primary-900 outline-none placeholder:text-primary-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500'

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border border-primary-200 bg-white p-5 sm:p-8">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
      )}

      <div>
        <label htmlFor="name" className="mb-1 block text-sm font-medium text-primary-800">
          Display name
        </label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required className={inputClass} />
      </div>

      <div>
        <label htmlFor="handle" className="mb-1 block text-sm font-medium text-primary-800">
          Handle
        </label>
        <div className="flex items-center gap-2">
          <span className="text-primary-500">@</span>
          <input
            id="handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            maxLength={30}
            required
            placeholder="your_pen_name"
            className={inputClass}
          />
        </div>
        <p className="mt-1 text-xs text-primary-500">3–30 characters: lowercase letters, numbers or _. Your page lives at /u/{handle || 'handle'}.</p>
      </div>

      <div>
        <label htmlFor="bio" className="mb-1 block text-sm font-medium text-primary-800">
          Bio
        </label>
        <textarea
          id="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={500}
          rows={4}
          placeholder="A few lines about you and what you write"
          className={inputClass}
        />
        <p className="mt-1 text-right text-xs text-primary-400">{bio.length}/500</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {savedHandle ? (
          <Link href={`/u/${savedHandle}`} className="text-sm text-accent-700 hover:underline">
            View your public profile →
          </Link>
        ) : (
          <span className="text-sm text-primary-500">Pick a handle to get a public profile page.</span>
        )}
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-accent-600 px-6 py-2 font-medium text-white shadow-sm transition-colors hover:bg-accent-700 disabled:opacity-60"
        >
          {saving && <Loader2 size={16} className="animate-spin" />}
          Save profile
        </button>
      </div>
    </form>
  )
}
