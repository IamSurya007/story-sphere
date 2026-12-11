'use client'

import { useMemo, useState } from 'react'
import type { StoryNote, StoryNoteKind } from '@prisma/client'
import { BookUser, MapPin, StickyNote, Plus, Trash2, X, ChevronLeft, Search } from 'lucide-react'
import { createStoryNote, deleteStoryNote, updateStoryNote } from '@/app/actions/story-bible'

interface StoryBiblePanelProps {
  storyId: string
  notes: StoryNote[]
  onNotesChange: (notes: StoryNote[]) => void
  onClose: () => void
  onError: (message: string) => void
}

const TABS: { kind: StoryNoteKind; label: string; singular: string; icon: JSX.Element; hint: string }[] = [
  { kind: 'CHARACTER', label: 'Characters', singular: 'character', icon: <BookUser size={13} />, hint: 'Looks, voice, relationships, what they want' },
  { kind: 'PLACE', label: 'Places', singular: 'place', icon: <MapPin size={13} />, hint: 'What it looks, sounds and smells like' },
  { kind: 'NOTE', label: 'Notes', singular: 'note', icon: <StickyNote size={13} />, hint: 'Plot threads, timeline, research, ideas' },
]

/** Private per-story reference: characters, places and notes. Edits save when the field loses focus. */
export function StoryBiblePanel({ storyId, notes, onNotesChange, onClose, onError }: StoryBiblePanelProps) {
  const [kind, setKind] = useState<StoryNoteKind>('CHARACTER')
  const [openId, setOpenId] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [filter, setFilter] = useState('')
  const [busy, setBusy] = useState(false)

  const tab = TABS.find((t) => t.kind === kind)!
  const visible = useMemo(
    () =>
      notes
        .filter((n) => n.kind === kind)
        .filter((n) => !filter || `${n.name} ${n.description}`.toLowerCase().includes(filter.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [notes, kind, filter],
  )
  const open = notes.find((n) => n.id === openId) ?? null

  const replace = (note: StoryNote) => onNotesChange(notes.map((n) => (n.id === note.id ? note : n)))

  const add = async () => {
    const name = newName.trim()
    if (!name) return
    setBusy(true)
    const result = await createStoryNote(storyId, kind, name)
    setBusy(false)
    if (result.error || !result.note) return onError(result.error ?? 'Failed to add entry')
    onNotesChange([...notes, result.note])
    setNewName('')
    setOpenId(result.note.id)
  }

  const save = async (note: StoryNote, data: { name?: string; description?: string }) => {
    if (data.name !== undefined && data.name.trim() === note.name) return
    if (data.description !== undefined && data.description === note.description) return
    const result = await updateStoryNote(note.id, data)
    if (result.error || !result.note) return onError(result.error ?? 'Failed to save entry')
    replace(result.note)
  }

  const remove = async (note: StoryNote) => {
    if (!confirm(`Delete "${note.name}" from your story bible?`)) return
    const result = await deleteStoryNote(note.id)
    if (result.error) return onError(result.error)
    onNotesChange(notes.filter((n) => n.id !== note.id))
    setOpenId(null)
  }

  return (
    // Narrow screens: a drawer over the editor (so the writing area isn't squeezed).
    // Wide screens: a column beside the editor.
    <aside className="fixed inset-y-0 right-0 z-40 flex h-screen w-80 max-w-[90vw] shrink-0 flex-col border-l border-gray-200 bg-white shadow-2xl xl:sticky xl:top-[97px] xl:z-10 xl:h-[calc(100vh-97px)] xl:shadow-none">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Story bible</h3>
          <p className="text-[10px] text-gray-400">Private. Readers never see this.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close story bible"
          className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        >
          <X size={16} />
        </button>
      </div>

      {open ? (
        // ── Entry detail ──────────────────────────────────────────────────────
        <div key={open.id} className="flex flex-1 flex-col overflow-y-auto p-4">
          <button
            type="button"
            onClick={() => setOpenId(null)}
            className="mb-3 flex items-center gap-1 self-start text-xs font-semibold text-gray-500 hover:text-gray-800"
          >
            <ChevronLeft size={14} /> All {tab.label.toLowerCase()}
          </button>
          <input
            defaultValue={open.name}
            onBlur={(e) => save(open, { name: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                e.currentTarget.blur()
              }
            }}
            maxLength={120}
            aria-label="Name"
            className="mb-3 w-full border-none bg-transparent text-lg font-bold text-gray-900 outline-none"
          />
          <textarea
            defaultValue={open.description}
            onBlur={(e) => save(open, { description: e.target.value })}
            maxLength={10000}
            placeholder={tab.hint}
            aria-label="Notes"
            className="min-h-[240px] w-full flex-1 resize-none rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm leading-relaxed text-gray-700 outline-none focus:border-violet-300 focus:bg-white focus:ring-2 focus:ring-violet-100"
          />
          <div className="mt-3 flex items-center justify-between text-[10px] text-gray-400">
            <span>Saves when you click away</span>
            <button
              type="button"
              onClick={() => remove(open)}
              className="flex items-center gap-1 text-gray-400 hover:text-red-600"
            >
              <Trash2 size={11} /> Delete
            </button>
          </div>
        </div>
      ) : (
        // ── List ─────────────────────────────────────────────────────────────
        <>
          <div className="flex gap-1 border-b border-gray-100 p-2">
            {TABS.map((t) => {
              const count = notes.filter((n) => n.kind === t.kind).length
              return (
                <button
                  key={t.kind}
                  type="button"
                  onClick={() => setKind(t.kind)}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
                    kind === t.kind ? 'bg-violet-50 text-violet-700' : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {t.icon}
                  {t.label}
                  {count > 0 && <span className="text-[10px] font-normal opacity-70">{count}</span>}
                </button>
              )
            })}
          </div>

          <div className="relative px-3 pt-3">
            <Search size={12} className="absolute left-5 top-[22px] text-gray-300" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              placeholder={`Search ${tab.label.toLowerCase()}…`}
              className="w-full rounded-md border border-gray-200 py-1.5 pl-7 pr-2 text-xs outline-none focus:border-violet-300"
            />
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-3">
            {visible.length === 0 ? (
              <p className="px-1 py-6 text-center text-xs text-gray-400">
                {filter ? 'No matches.' : `No ${tab.label.toLowerCase()} yet. Add your first ${tab.singular} below.`}
              </p>
            ) : (
              visible.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setOpenId(n.id)}
                  className="block w-full rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-gray-50"
                >
                  <span className="block truncate text-sm font-medium text-gray-800">{n.name}</span>
                  {n.description && <span className="line-clamp-2 text-xs text-gray-500">{n.description}</span>}
                </button>
              ))
            )}
          </div>

          {/* Not a <form>: the panel sits inside the editor's form */}
          <div className="flex gap-2 border-t border-gray-100 p-3">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  add()
                }
              }}
              maxLength={120}
              placeholder={`New ${tab.singular} name`}
              className="min-w-0 flex-1 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs outline-none focus:border-violet-300"
            />
            <button
              type="button"
              onClick={add}
              disabled={busy || !newName.trim()}
              className="flex items-center gap-1 rounded-md bg-violet-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
            >
              <Plus size={12} /> Add
            </button>
          </div>
        </>
      )}
    </aside>
  )
}
