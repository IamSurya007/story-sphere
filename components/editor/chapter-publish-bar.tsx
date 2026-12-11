'use client'

import { useEffect, useState } from 'react'
import { format, formatDistanceToNow } from 'date-fns'
import { CalendarClock, Loader2, Send, Undo2, X } from 'lucide-react'
import { chapterState } from '@/lib/stories'

interface ChapterPublishBarProps {
  title: string
  publishedAt: Date | string | null
  busy: boolean
  onPublishNow: () => void
  /** Back to draft: unpublishes, or cancels a schedule */
  onToDraft: () => void
  /** ISO time to go live */
  onSchedule: (iso: string) => void
}

/** Value for <input type="datetime-local"> in the writer's own time zone */
const toLocalInput = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm")

/** Default suggestion: tomorrow at 9:00 */
const defaultSlot = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(9, 0, 0, 0)
  return d
}

export function ChapterPublishBar({ title, publishedAt, busy, onPublishNow, onToDraft, onSchedule }: ChapterPublishBarProps) {
  const [picking, setPicking] = useState(false)
  const [value, setValue] = useState('')
  const [, setTick] = useState(0)

  // Re-check every 30s so a scheduled chapter flips to "published" on time
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000)
    return () => clearInterval(id)
  }, [])

  const state = chapterState({ publishedAt })
  const when = publishedAt ? new Date(publishedAt) : null

  const openPicker = () => {
    setValue(toLocalInput(state === 'scheduled' && when ? when : defaultSlot()))
    setPicking(true)
  }

  const confirmSchedule = () => {
    if (!value) return
    onSchedule(new Date(value).toISOString()) // local time → UTC
    setPicking(false)
  }

  const now = new Date()
  const min = toLocalInput(new Date(now.getTime() + 2 * 60_000))
  const max = toLocalInput(new Date(now.getTime() + 365 * 86_400_000))

  return (
    <div className="mb-5 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-gray-500">
          <span className="font-semibold text-gray-700">{title}</span> is{' '}
          {state === 'published' && <span className="text-green-700">published. Readers see changes as they autosave.</span>}
          {state === 'scheduled' && when && (
            <span className="text-sky-700">
              scheduled for {format(when, 'EEE d MMM, h:mm a')} ({formatDistanceToNow(when, { addSuffix: true })}). Readers
              can&apos;t see it yet.
            </span>
          )}
          {state === 'draft' && <span className="text-amber-700">a draft. Only you can see it.</span>}
        </span>

        <div className="flex items-center gap-1.5">
          {busy && <Loader2 size={13} className="animate-spin text-gray-400" />}

          {state !== 'published' && (
            <button
              type="button"
              onClick={openPicker}
              disabled={busy}
              className="flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2.5 py-1 font-semibold text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-60"
            >
              <CalendarClock size={12} />
              {state === 'scheduled' ? 'Reschedule' : 'Schedule'}
            </button>
          )}

          {state === 'scheduled' && (
            <button
              type="button"
              onClick={onToDraft}
              disabled={busy}
              className="flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2.5 py-1 font-semibold text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-60"
            >
              <X size={12} />
              Cancel schedule
            </button>
          )}

          {state === 'published' ? (
            <button
              type="button"
              onClick={onToDraft}
              disabled={busy}
              className="flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2.5 py-1 font-semibold text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-60"
            >
              <Undo2 size={12} />
              Unpublish
            </button>
          ) : (
            <button
              type="button"
              onClick={onPublishNow}
              disabled={busy}
              className="flex items-center gap-1 rounded-md bg-green-600 px-2.5 py-1 font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-60"
            >
              <Send size={12} />
              Publish now
            </button>
          )}
        </div>
      </div>

      {picking && (
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-gray-200 pt-2">
          <label htmlFor="chapter-schedule" className="text-gray-500">
            Go live on
          </label>
          <input
            id="chapter-schedule"
            type="datetime-local"
            value={value}
            min={min}
            max={max}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault() // don't submit the editor form
                confirmSchedule()
              }
              if (e.key === 'Escape') setPicking(false)
            }}
            className="rounded-md border border-gray-200 bg-white px-2 py-1 text-gray-700 outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300"
          />
          <span className="text-gray-400">your time ({Intl.DateTimeFormat().resolvedOptions().timeZone})</span>
          <div className="ml-auto flex gap-1.5">
            <button
              type="button"
              onClick={() => setPicking(false)}
              className="rounded-md px-2.5 py-1 font-semibold text-gray-500 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmSchedule}
              disabled={!value || busy}
              className="rounded-md bg-sky-600 px-2.5 py-1 font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              {state === 'scheduled' ? 'Save new time' : 'Schedule chapter'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
