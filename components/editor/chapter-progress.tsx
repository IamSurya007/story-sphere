'use client'

import { useEffect, useState } from 'react'
import { Target } from 'lucide-react'
import { updateChapter } from '@/app/actions/chapters'

interface ChapterProgressProps {
  chapterId: string
  words: number
  sessionWords: number
  wordGoal: number | null
  onGoalSaved: (goal: number | null) => void
  onError: (message: string) => void
  compact?: boolean
}

const WORDS_PER_MINUTE = 220

/** Word count, reading time, words written this session, and an optional chapter goal. */
export function ChapterProgress({
  chapterId,
  words,
  sessionWords,
  wordGoal,
  onGoalSaved,
  onError,
  compact = false,
}: ChapterProgressProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(wordGoal ? String(wordGoal) : '')

  useEffect(() => {
    setDraft(wordGoal ? String(wordGoal) : '')
    setEditing(false)
  }, [chapterId, wordGoal])

  const saveGoal = async () => {
    setEditing(false)
    const parsed = draft.trim() ? parseInt(draft, 10) : null
    if (parsed === wordGoal || (parsed !== null && Number.isNaN(parsed))) return
    const result = await updateChapter(chapterId, { wordGoal: parsed })
    if (result.error) onError(result.error)
    else onGoalSaved(parsed)
  }

  const minutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE))
  const pct = wordGoal ? Math.min(100, Math.round((words / wordGoal) * 100)) : 0
  const reached = wordGoal !== null && words >= wordGoal

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-500 ${compact ? '' : 'py-0.5'}`}>
      <span className="tabular-nums">
        <span className="font-semibold text-gray-700">{words.toLocaleString()}</span> words
      </span>
      <span>{minutes} min read</span>
      {sessionWords !== 0 && (
        <span className={`tabular-nums ${sessionWords > 0 ? 'text-green-700' : 'text-gray-400'}`}>
          {sessionWords > 0 ? '+' : ''}
          {sessionWords.toLocaleString()} this session
        </span>
      )}

      <span className="flex items-center gap-1.5">
        <Target size={12} className={reached ? 'text-green-600' : 'text-gray-400'} />
        {editing ? (
          <input
            autoFocus
            type="number"
            min={1}
            max={200000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={saveGoal}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                // The editor is one big <form>; don't let Enter submit it
                e.preventDefault()
                ;(e.target as HTMLInputElement).blur()
              }
              if (e.key === 'Escape') {
                setDraft(wordGoal ? String(wordGoal) : '')
                setEditing(false)
              }
            }}
            placeholder="e.g. 2000"
            aria-label="Chapter word goal"
            className="w-20 rounded border border-violet-300 bg-white px-1.5 py-0.5 text-xs text-gray-800 outline-none focus:ring-1 focus:ring-violet-400"
          />
        ) : wordGoal ? (
          <button
            type="button"
            onClick={() => setEditing(true)}
            title="Change chapter goal"
            className="flex items-center gap-2 hover:text-gray-700"
          >
            <span className="relative h-1.5 w-24 overflow-hidden rounded-full bg-gray-200">
              <span
                className={`absolute inset-y-0 left-0 rounded-full ${reached ? 'bg-green-500' : 'bg-violet-500'}`}
                style={{ width: `${pct}%` }}
              />
            </span>
            <span className="tabular-nums">
              {reached ? 'Goal reached' : `${pct}% of ${wordGoal.toLocaleString()}`}
            </span>
          </button>
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="hover:text-violet-600">
            Set a goal
          </button>
        )}
      </span>
    </div>
  )
}
