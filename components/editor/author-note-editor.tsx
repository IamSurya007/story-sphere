'use client'

import { useEffect, useState } from 'react'
import { MessageSquareText, ChevronDown, ChevronRight } from 'lucide-react'
import { updateChapter } from '@/app/actions/chapters'

interface AuthorNoteEditorProps {
  chapterId: string
  note: string | null
  onSaved: (note: string | null) => void
  onError: (message: string) => void
}

/** Optional note from the author, shown to readers at the end of the chapter. Saves on blur. */
export function AuthorNoteEditor({ chapterId, note, onSaved, onError }: AuthorNoteEditorProps) {
  const [open, setOpen] = useState(!!note)
  const [draft, setDraft] = useState(note ?? '')
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')

  useEffect(() => {
    setDraft(note ?? '')
    setOpen(!!note)
    setStatus('idle')
    // Reset only when switching chapters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterId])

  const save = async () => {
    const next = draft.trim() || null
    if (next === (note ?? null)) return
    setStatus('saving')
    const result = await updateChapter(chapterId, { authorNote: next })
    if (result.error) {
      setStatus('idle')
      onError(result.error)
    } else {
      setStatus('saved')
      onSaved(next)
    }
  }

  return (
    <div className="mt-10 border-t border-dashed border-gray-200 pt-5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-800"
      >
        {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        <MessageSquareText size={13} />
        Author&apos;s note
        {note && !open && <span className="font-normal text-gray-400">· added</span>}
      </button>
      {open && (
        <div className="mt-2">
          <textarea
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value)
              setStatus('idle')
            }}
            onBlur={save}
            maxLength={2000}
            rows={3}
            placeholder="Thank your readers, explain a reference, or tease the next chapter. Shown after the chapter once it's published."
            className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 outline-none focus:border-violet-300 focus:bg-white focus:ring-2 focus:ring-violet-100"
          />
          <div className="flex justify-between text-[10px] text-gray-400">
            <span>{status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved' : 'Saves when you click away'}</span>
            <span>{draft.length}/2000</span>
          </div>
        </div>
      )}
    </div>
  )
}
