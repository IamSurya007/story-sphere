'use client'

import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'

const STORAGE_KEY = 'storysphere:author-notes-collapsed'

/**
 * Author's note after a chapter. Readers can fold it away; the choice is
 * remembered on this device for every story. Long notes start folded.
 */
export function AuthorNote({ note, byline }: { note: string; byline: string | null }) {
  const long = note.length > 400
  const [open, setOpen] = useState(!long)

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) === '1') setOpen(false)
  }, [])

  const toggle = () => {
    const next = !open
    setOpen(next)
    localStorage.setItem(STORAGE_KEY, next ? '0' : '1')
  }

  return (
    <aside className="author-note mt-10 rounded-lg border-l-4 border-accent-300 bg-accent-50/60">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-5 py-3 text-left"
      >
        <span className="text-xs font-semibold uppercase tracking-wider text-accent-700">
          Author&apos;s note{byline ? ` · ${byline}` : ''}
        </span>
        <span className="flex items-center gap-1 text-xs text-accent-600">
          {!open && <span className="normal-case">Show</span>}
          <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      {open && (
        <p className="whitespace-pre-line px-5 pb-4 text-sm leading-relaxed text-primary-700">{note}</p>
      )}
    </aside>
  )
}
