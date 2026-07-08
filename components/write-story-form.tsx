'use client'

import {
  useState,
  useCallback,
  useEffect,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { useRouter } from 'next/navigation'
import { useEditorStore } from '@/stores/editor-store'
import { createStory, updateStory, uploadStoryImage } from '@/app/actions/stories'
import { blocksToHTML } from '@/lib/editor/blocks-to-html'
import { htmlToBlocks } from '@/lib/editor/html-to-blocks'
import type { Block } from '@/lib/editor/types'
import type { Story } from '@prisma/client'
import StoryEditor from '@/components/editor/editor-container'
import EditorToolbar from '@/components/editor/toolbar/editor-toolbar'
import {
  Eye,
  EyeOff,
  Save,
  ChevronLeft,
  Loader2,
  X,
  Hash,
} from 'lucide-react'

interface WriteStoryFormProps {
  story?: Story
}

export function WriteStoryForm({ story }: WriteStoryFormProps) {
  const router = useRouter()

  const [title, setTitle] = useState(story?.title || '')
  const [tags, setTags] = useState<string[]>(story?.tags || [])
  const [tagInput, setTagInput] = useState('')
  const [visibility, setVisibility] = useState<'PRIVATE' | 'PUBLIC'>(
    story?.visibility || 'PRIVATE'
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // ── Live word count ─────────────────────────────────────────────────────────
  const editorBlocks = useEditorStore((s) => s.blocks)
  const resetEditor = useEditorStore((s) => s.resetEditor)

  const wordCount = editorBlocks.reduce((acc, b) => {
    if ('text' in b.data && typeof (b.data as { text?: string }).text === 'string') {
      return acc + (b.data as { text: string }).text.trim().split(/\s+/).filter(Boolean).length
    }
    if ('items' in b.data) {
      return acc + (b.data as { items: string[] }).items.join(' ').trim().split(/\s+/).filter(Boolean).length
    }
    return acc
  }, 0)

  // ── Parse HTML → blocks (client-only, DOMParser unavailable on server) ──────
  const [initialBlocks, setInitialBlocks] = useState<Block[] | undefined>()
  useEffect(() => {
    if (story?.content) setInitialBlocks(htmlToBlocks(story.content) as Block[])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Direct file upload ──────────────────────────────────────────────────────
  const uploadFile = useCallback(async (file: File): Promise<string | null> => {
    const fd = new FormData()
    fd.append('file', file)
    const result = await uploadStoryImage(fd)
    if (result.error) { setError(result.error); return null }
    return result.imageUrl ?? null
  }, [])

  // ── Tags ────────────────────────────────────────────────────────────────────
  const handleAddTag = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    const value = e.currentTarget.value.trim().toLowerCase()
    if (e.key !== 'Enter' || !value) return
    e.preventDefault()
    setTags((prev) => (prev.includes(value) ? prev : [...prev, value]))
    setTagInput('')
  }, [])

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      setError('')
      setSaving(true)
      try {
        const htmlContent = blocksToHTML(editorBlocks)
        if (!htmlContent.trim()) {
          setError('Please add some content before publishing.')
          setSaving(false)
          return
        }
        const fd = new FormData()
        fd.append('title', title)
        fd.append('content', htmlContent)
        fd.append('tags', JSON.stringify(tags))
        fd.append('visibility', visibility)
        fd.append('imageUrls', JSON.stringify([]))

        const result = story ? await updateStory(story.id, fd) : await createStory(fd)

        if (result.error) {
          setError(result.error)
          setSaving(false) // only reset on error — on success we navigate away
        } else {
          // Keep saving=true so the button stays in "Saving…" state during navigation.
          // revalidatePath() inside the server actions handles cache busting — no
          // need for router.refresh() which would re-fetch this page before we leave.
          const targetId = story?.id ?? ('storyId' in result ? result.storyId : undefined)
          router.push(targetId ? `/story/${targetId}` : '/me')
        }
      } catch {
        setError('Failed to save story')
        setSaving(false)
      }
    },
    [editorBlocks, router, story, tags, title, visibility]
  )

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-screen flex-col bg-[#f8f8f7]"
    >
      {/* ════════════════════════════════════════════════════════════════════
          ROW 1 — Menu bar  (Google Docs style: app name + actions)
      ════════════════════════════════════════════════════════════════════ */}
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-2 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">

        {/* Back */}
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
        >
          <ChevronLeft size={18} />
        </button>

        {/* Doc icon + title breadcrumb */}
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium leading-tight text-gray-800">
            {title || 'Untitled story'}
          </span>
          <span className="text-[10px] text-gray-400">StorySphere</span>
        </div>

        {/* Word count */}
        <span className="hidden tabular-nums text-xs text-gray-400 sm:block">
          {wordCount} {wordCount === 1 ? 'word' : 'words'}
        </span>

        {/* Visibility pill */}
        <div className="flex items-center rounded-lg border border-gray-200 bg-gray-50 p-0.5">
          <button
            type="button"
            onClick={() => setVisibility('PRIVATE')}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
              visibility === 'PRIVATE'
                ? 'bg-white text-gray-800 shadow-sm'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <EyeOff size={11} />
            Private
          </button>
          <button
            type="button"
            onClick={() => setVisibility('PUBLIC')}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
              visibility === 'PUBLIC'
                ? 'bg-white text-gray-800 shadow-sm'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Eye size={11} />
            Public
          </button>
        </div>

        {/* Publish / Update */}
        <button
          type="submit"
          disabled={saving}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 active:scale-95"
        >
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
          {saving ? 'Saving…' : story ? 'Update' : 'Publish'}
        </button>
      </div>

      {/* ════════════════════════════════════════════════════════════════════
          ROW 2 — Block insert toolbar  (sticky, below menu bar)
      ════════════════════════════════════════════════════════════════════ */}
      <div className="sticky top-[49px] z-20 border-b border-gray-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="mx-auto max-w-[860px] px-4">
          <EditorToolbar />
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════
          DOCUMENT BODY — paper on warm gray canvas (Google Docs feel)
      ════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-1 justify-center px-4 py-10">
        {/* Paper */}
        <div className="w-full max-w-[860px] rounded-sm bg-white px-16 py-14 shadow-[0_1px_8px_rgba(0,0,0,0.08),0_4px_24px_rgba(0,0,0,0.04)]">

          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* ── Title ──────────────────────────────────────────────────────── */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Title"
            className="mb-3 w-full border-none bg-transparent text-[2.75rem] font-extrabold leading-tight tracking-tight text-gray-950 placeholder:text-gray-200 outline-none"
          />

          {/* ── Tags ───────────────────────────────────────────────────────── */}
          <div className="mb-10 flex flex-wrap items-center gap-2 border-b border-dashed border-gray-200 pb-7">
            <Hash size={13} className="shrink-0 text-gray-300" />
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700 ring-1 ring-violet-100"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                  className="text-violet-400 hover:text-violet-700 transition-colors"
                >
                  <X size={9} />
                </button>
              </span>
            ))}
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder={tags.length === 0 ? 'Add tags… (press Enter)' : 'Add tag…'}
              className="min-w-[140px] border-none bg-transparent text-sm text-gray-400 placeholder:text-gray-300 outline-none"
            />
          </div>

          {/* ── Editor blocks ──────────────────────────────────────────────── */}
          <StoryEditor initialBlocks={initialBlocks} uploadFile={uploadFile} />
        </div>
      </div>
    </form>
  )
}
