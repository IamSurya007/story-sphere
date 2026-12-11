'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ImagePlus, Library, Loader2, Plus, Trash2, X } from 'lucide-react'
import { createSeries } from '@/app/actions/series'
import type { ContentRating, StoryStatus } from '@prisma/client'
import { CONTENT_RATINGS, GENRES, LANGUAGES, STORY_STATUSES } from '@/lib/stories'

export interface StoryMeta {
  synopsis: string
  coverImageUrl: string
  genre: string
  language: string
  contentRating: ContentRating
  status: StoryStatus
  showAuthor: boolean
  /** '' = not in a series */
  seriesId: string
  seriesOrder: number | null
}

export interface SeriesOption {
  id: string
  title: string
  /** Book numbers already used by the writer's other stories in it */
  usedOrders: number[]
}

interface StorySettingsModalProps {
  meta: StoryMeta
  onChange: (meta: StoryMeta) => void
  onClose: () => void
  uploadFile: (file: File) => Promise<string | null>
  isPublic: boolean
  publishedChapterCount: number
  seriesList: SeriesOption[]
  onSeriesCreated: (series: SeriesOption) => void
}

const fieldClass =
  'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100'

export function StorySettingsModal({
  meta,
  onChange,
  onClose,
  uploadFile,
  isPublic,
  publishedChapterCount,
  seriesList,
  onSeriesCreated,
}: StorySettingsModalProps) {
  const [uploading, setUploading] = useState(false)
  const [newSeries, setNewSeries] = useState<string | null>(null)
  const [seriesError, setSeriesError] = useState('')
  const [creatingSeries, setCreatingSeries] = useState(false)

  // Suggest the next free book number in a series
  const nextOrder = (seriesId: string) => {
    const used = seriesList.find((s) => s.id === seriesId)?.usedOrders ?? []
    return used.length ? Math.max(...used) + 1 : 1
  }

  const chooseSeries = (value: string) => {
    if (value === '__new') {
      setNewSeries('')
      return
    }
    onChange({ ...meta, seriesId: value, seriesOrder: value ? meta.seriesOrder ?? nextOrder(value) : null })
  }

  const saveNewSeries = async () => {
    if (newSeries === null || !newSeries.trim() || creatingSeries) return
    setCreatingSeries(true)
    setSeriesError('')
    const result = await createSeries(newSeries)
    setCreatingSeries(false)
    if (result.error || !result.series) {
      setSeriesError(result.error ?? 'Could not create the series')
      return
    }
    const option = seriesList.find((s) => s.id === result.series!.id) ?? { ...result.series, usedOrders: [] }
    if (!seriesList.some((s) => s.id === option.id)) onSeriesCreated(option)
    onChange({ ...meta, seriesId: option.id, seriesOrder: option.usedOrders.length ? Math.max(...option.usedOrders) + 1 : 1 })
    setNewSeries(null)
  }
  const fileInput = useRef<HTMLInputElement>(null)

  const set = <K extends keyof StoryMeta>(key: K, value: StoryMeta[K]) => onChange({ ...meta, [key]: value })

  const handleCover = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    const url = await uploadFile(file)
    setUploading(false)
    if (url) set('coverImageUrl', url)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Story settings</h3>
            <p className="text-xs text-gray-500">How readers find and see your story. Changes save automatically.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {isPublic && publishedChapterCount === 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              This story is public but has no published chapters, so readers can&apos;t find it yet. Publish a
              chapter from the chapter list.
            </div>
          )}

          <div className="flex gap-5">
            {/* Cover */}
            <div className="shrink-0">
              <span className="mb-1 block text-xs font-semibold text-gray-600">Cover</span>
              <div className="relative flex h-40 w-28 items-center justify-center overflow-hidden rounded-md border border-dashed border-gray-300 bg-gray-50">
                {meta.coverImageUrl ? (
                  <Image src={meta.coverImageUrl} alt="Cover" fill sizes="112px" className="object-cover" />
                ) : uploading ? (
                  <Loader2 size={20} className="animate-spin text-violet-500" />
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="flex flex-col items-center gap-1 text-xs text-gray-400 hover:text-violet-600"
                  >
                    <ImagePlus size={20} />
                    Upload
                  </button>
                )}
              </div>
              {meta.coverImageUrl && (
                <div className="mt-1 flex gap-2 text-xs">
                  <button type="button" onClick={() => fileInput.current?.click()} className="text-violet-600 hover:underline">
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => set('coverImageUrl', '')}
                    className="flex items-center gap-0.5 text-gray-400 hover:text-red-600"
                  >
                    <Trash2 size={11} /> Remove
                  </button>
                </div>
              )}
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  handleCover(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </div>

            {/* Synopsis */}
            <div className="min-w-0 flex-1">
              <label htmlFor="synopsis" className="mb-1 block text-xs font-semibold text-gray-600">
                Synopsis
              </label>
              <textarea
                id="synopsis"
                value={meta.synopsis}
                onChange={(e) => set('synopsis', e.target.value)}
                maxLength={2000}
                rows={7}
                placeholder="What is your story about? This shows on story cards and the story page."
                className={fieldClass}
              />
              <p className="mt-0.5 text-right text-[10px] text-gray-400">{meta.synopsis.length}/2000</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="genre" className="mb-1 block text-xs font-semibold text-gray-600">
                Genre
              </label>
              <select id="genre" value={meta.genre} onChange={(e) => set('genre', e.target.value)} className={fieldClass}>
                <option value="">Not set</option>
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="language" className="mb-1 block text-xs font-semibold text-gray-600">
                Language
              </label>
              <select id="language" value={meta.language} onChange={(e) => set('language', e.target.value)} className={fieldClass}>
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="status" className="mb-1 block text-xs font-semibold text-gray-600">
                Status
              </label>
              <select
                id="status"
                value={meta.status}
                onChange={(e) => set('status', e.target.value as StoryStatus)}
                className={fieldClass}
              >
                {STORY_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rating" className="mb-1 block text-xs font-semibold text-gray-600">
                Content rating
              </label>
              <select
                id="rating"
                value={meta.contentRating}
                onChange={(e) => set('contentRating', e.target.value as ContentRating)}
                className={fieldClass}
              >
                {CONTENT_RATINGS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}: {r.hint}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Series */}
          <div>
            <label htmlFor="series" className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-gray-600">
              <Library size={13} /> Series
            </label>
            {newSeries === null ? (
              <div className="flex gap-2">
                <select
                  id="series"
                  value={meta.seriesId}
                  onChange={(e) => chooseSeries(e.target.value)}
                  className={fieldClass}
                >
                  <option value="">Not part of a series</option>
                  {seriesList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                  <option value="__new">+ New series…</option>
                </select>
                {meta.seriesId && (
                  <label className="flex shrink-0 items-center gap-1.5 text-sm text-gray-600">
                    Book
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={meta.seriesOrder ?? ''}
                      onChange={(e) => set('seriesOrder', e.target.value ? Math.max(1, Math.min(999, Number(e.target.value))) : null)}
                      onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                      aria-label="Book number in the series"
                      className="w-16 rounded-lg border border-gray-200 px-2 py-2 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  id="series"
                  value={newSeries}
                  onChange={(e) => setNewSeries(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault() // don't submit the editor form
                      void saveNewSeries()
                    }
                    if (e.key === 'Escape') setNewSeries(null)
                  }}
                  placeholder="Series name, e.g. The Salt Ledger Cycle"
                  maxLength={120}
                  autoFocus
                  className={fieldClass}
                />
                <button
                  type="button"
                  onClick={saveNewSeries}
                  disabled={!newSeries.trim() || creatingSeries}
                  className="flex shrink-0 items-center gap-1 rounded-lg bg-violet-600 px-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                >
                  {creatingSeries ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  Create
                </button>
                <button type="button" onClick={() => setNewSeries(null)} className="px-2 text-sm text-gray-500 hover:text-gray-800">
                  Cancel
                </button>
              </div>
            )}
            {seriesError && <p className="mt-1 text-xs text-red-600">{seriesError}</p>}
            {meta.seriesId && !meta.showAuthor && (
              <p className="mt-1 text-xs text-gray-500">
                Readers only see series links on stories that show your name, so this anonymous story stays unlinked.
              </p>
            )}
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 p-3">
            <input
              type="checkbox"
              checked={meta.showAuthor}
              onChange={(e) => set('showAuthor', e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-violet-600"
            />
            <span className="text-sm">
              <span className="font-medium text-gray-800">Show my name as the author</span>
              <span className="block text-xs text-gray-500">
                Off: the story is shared anonymously and doesn&apos;t appear on your profile. Set your name and handle in{' '}
                <Link href="/settings/profile" target="_blank" className="text-violet-600 hover:underline">
                  profile settings
                </Link>
                .
              </span>
            </span>
          </label>
        </div>

        <div className="flex justify-end border-t border-gray-100 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
