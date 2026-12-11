'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, Replace, Search, X } from 'lucide-react'
import { buildMatcher, findInHtml, replaceInHtml, type FindOptions } from '@/lib/editor/find-replace'

export interface ChapterText {
  id: string
  title: string
  content: string
}

interface FindReplaceModalProps {
  /** Current text of every chapter, the open one included */
  getChapters: () => ChapterText[]
  /** Saves the changed chapters; resolves once done */
  onReplace: (changes: { id: string; content: string }[], summary: string) => Promise<void>
  onJumpToChapter: (chapterId: string) => void
  onClose: () => void
  /** Text to search for when the dialog opens */
  initialTerm?: string
}

/** Find (and replace) across all chapters of the story. */
export function FindReplaceModal({
  getChapters,
  onReplace,
  onJumpToChapter,
  onClose,
  initialTerm = '',
}: FindReplaceModalProps) {
  const [term, setTerm] = useState(initialTerm)
  const [replacement, setReplacement] = useState('')
  const [opts, setOpts] = useState<FindOptions>({ caseSensitive: false, wholeWord: true })
  const [chapters, setChapters] = useState<ChapterText[]>(() => getChapters())
  const [working, setWorking] = useState(false)
  const [done, setDone] = useState('')
  const findRef = useRef<HTMLInputElement>(null)

  useEffect(() => findRef.current?.focus(), [])

  // Esc closes the dialog wherever focus is inside it
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const matcher = useMemo(() => buildMatcher(term, opts), [term, opts])
  const results = useMemo(() => {
    if (!matcher) return []
    return chapters
      .map((c) => ({ chapter: c, ...findInHtml(c.content, matcher) }))
      .filter((r) => r.count > 0)
  }, [chapters, matcher])
  const total = results.reduce((n, r) => n + r.count, 0)

  const replaceAll = async () => {
    if (!matcher || total === 0) return
    const what = `${total} ${total === 1 ? 'match' : 'matches'} in ${results.length} ${results.length === 1 ? 'chapter' : 'chapters'}`
    if (!confirm(`Replace ${what} of "${term}" with "${replacement}"?\n\nEach chapter's previous text is kept in its History, so you can restore it.`)) {
      return
    }
    setWorking(true)
    const changes = results.map((r) => ({ id: r.chapter.id, content: replaceInHtml(r.chapter.content, matcher, replacement).html }))
    await onReplace(changes, `Before replacing "${term}" with "${replacement}"`)
    setWorking(false)
    setDone(`Replaced ${what}.`)
    setChapters(getChapters())
  }

  const stopEnter = (e: React.KeyboardEvent) => {
    // The editor is one big <form>; Enter must not submit it
    if (e.key === 'Enter') e.preventDefault()
  }

  const toggle = (key: keyof FindOptions) => setOpts((o) => ({ ...o, [key]: !o[key] }))

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-gray-900/40 p-4 pt-[10vh] backdrop-blur-sm">
      <div className="flex max-h-[75vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
          <h3 className="text-base font-bold text-gray-900">Find &amp; replace in all chapters</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-2 border-b border-gray-100 px-5 py-4">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              ref={findRef}
              value={term}
              onChange={(e) => {
                setTerm(e.target.value)
                setDone('')
              }}
              onKeyDown={stopEnter}
              placeholder="Find (e.g. a character's name)"
              aria-label="Find"
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
            />
          </div>
          <div className="relative">
            <Replace size={14} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              value={replacement}
              onChange={(e) => setReplacement(e.target.value)}
              onKeyDown={stopEnter}
              placeholder="Replace with"
              aria-label="Replace with"
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex gap-3 text-xs text-gray-600">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" checked={opts.wholeWord} onChange={() => toggle('wholeWord')} className="accent-violet-600" />
                Whole words
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" checked={opts.caseSensitive} onChange={() => toggle('caseSensitive')} className="accent-violet-600" />
                Match case
              </label>
            </div>
            <button
              type="button"
              onClick={replaceAll}
              disabled={working || total === 0}
              className="flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-violet-700 disabled:opacity-50"
            >
              {working && <Loader2 size={12} className="animate-spin" />}
              Replace all{total > 0 ? ` (${total})` : ''}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3">
          {done && <p className="mb-3 rounded-md bg-green-50 px-3 py-2 text-xs text-green-700">{done}</p>}
          {!term ? (
            <p className="py-6 text-center text-xs text-gray-400">Type a word or phrase to search every chapter.</p>
          ) : results.length === 0 ? (
            <p className="py-6 text-center text-xs text-gray-400">No matches.</p>
          ) : (
            <>
              <p className="mb-2 text-xs text-gray-500">
                {total} {total === 1 ? 'match' : 'matches'} in {results.length} {results.length === 1 ? 'chapter' : 'chapters'}
              </p>
              <ul className="space-y-2">
                {results.map((r) => (
                  <li key={r.chapter.id}>
                    <button
                      type="button"
                      onClick={() => onJumpToChapter(r.chapter.id)}
                      title="Open this chapter"
                      className="block w-full rounded-lg border border-gray-100 px-3 py-2 text-left hover:border-violet-200 hover:bg-violet-50/40"
                    >
                      <span className="flex items-center justify-between text-sm font-medium text-gray-800">
                        {r.chapter.title}
                        <span className="text-xs font-normal text-gray-400">{r.count}</span>
                      </span>
                      {r.snippets.map((s, i) => (
                        <span key={i} className="mt-0.5 block truncate text-xs text-gray-500">
                          {s}
                        </span>
                      ))}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
