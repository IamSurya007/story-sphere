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
import { Eye, EyeOff, Save, ChevronLeft, Loader2, X, Hash } from 'lucide-react'

interface WriteStoryFormProps {
  story?: Story
}

export default function WriteStoryForm({ story }: WriteStoryFormProps) {
  const router = useRouter()

  const [title, setTitle] = useState(story?.title || '')
  const [tags, setTags] = useState<string[]>(story?.tags || [])
  const [tagInput, setTagInput] = useState('')
  const [visibility, setVisibility] = useState<'PRIVATE' | 'PUBLIC'>(story?.visibility || 'PRIVATE')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Live word count
  const editorBlocks = useEditorStore((s) => s.blocks)
  const wordCount = editorBlocks.reduce((acc, b) => {
    if ('text' in b.data && typeof (b.data as { text?: string }).text === 'string')
      return acc + (b.data as { text: string }).text.trim().split(/\s+/).filter(Boolean).length
    if ('items' in b.data)
      return acc + (b.data as { items: string[] }).items.join(' ').trim().split(/\s+/).filter(Boolean).length
    return acc
  }, 0)

  // Parse HTML → blocks (client-only)
  const [initialBlocks, setInitialBlocks] = useState<Block[] | undefined>()
  useEffect(() => {
    if (story?.content) setInitialBlocks(htmlToBlocks(story.content) as Block[])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // File upload
  const uploadFile = useCallback(async (file: File): Promise<string | null> => {
    const fd = new FormData()
    fd.append('file', file)
    const result = await uploadStoryImage(fd)
    if (result.error) { setError(result.error); return null }
    return result.imageUrl ?? null
  }, [])

  // Tags
  const handleAddTag = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    const value = e.currentTarget.value.trim().toLowerCase()
    if (e.key !== 'Enter' || !value) return
    e.preventDefault()
    setTags((prev) => (prev.includes(value) ? prev : [...prev, value]))
    setTagInput('')
  }, [])

  // Submit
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
          setSaving(false)
        } else {
          // Stay in "Saving…" until the component unmounts on the new page.
          // router.refresh() intentionally removed — revalidatePath in server
          // actions handles cache busting; refresh() would re-fetch this page.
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
    <form onSubmit={handleSubmit} className="flex min-h-screen flex-col bg-[#f8f8f7]">

      {/* ── ROW 1: Menu bar ─────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-gray-200 bg-white px-3 py-2 shadow-[0_1px_3px_rgba(0,0,0,0.06)] sm:gap-3 sm:px-4">

        {/* Back */}
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
        >
          <ChevronLeft size={18} />
        </button>

        {/* Doc name */}
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium leading-tight text-gray-800">
            {title || 'Untitled story'}
          </span>
          <span className="text-[10px] text-gray-400">StorySphere</span>
        </div>

        {/* Word count — hidden on mobile */}
        <span className="hidden tabular-nums text-xs text-gray-400 sm:block">
          {wordCount} {wordCount === 1 ? 'word' : 'words'}
        </span>

        {/* Visibility toggle — icon-only on mobile, label on sm+ */}
        <div className="flex items-center rounded-lg border border-gray-200 bg-gray-50 p-0.5">
          <button
            type="button"
            onClick={() => setVisibility('PRIVATE')}
            className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-all sm:px-2.5 ${
              visibility === 'PRIVATE' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <EyeOff size={12} />
            <span className="hidden sm:inline">Private</span>
          </button>
          <button
            type="button"
            onClick={() => setVisibility('PUBLIC')}
            className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-all sm:px-2.5 ${
              visibility === 'PUBLIC' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Eye size={12} />
            <span className="hidden sm:inline">Public</span>
          </button>
        </div>

        {/* Publish */}
        <button
          type="submit"
          disabled={saving}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 active:scale-95 sm:px-4 sm:text-sm"
        >
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
          <span>{saving ? 'Saving…' : story ? 'Update' : 'Publish'}</span>
        </button>
      </div>

      {/* ── ROW 2: Block toolbar ─────────────────────────────────────────────── */}
      <div className="sticky top-[49px] z-20 border-b border-gray-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        {/* overflow-x-auto lets toolbar scroll on narrow screens */}
        <div className="mx-auto max-w-[860px] overflow-x-auto px-3 sm:px-4">
          <EditorToolbar />
        </div>
      </div>

      {/* ── Document canvas ──────────────────────────────────────────────────── */}
      <div className="flex flex-1 justify-center sm:px-4 sm:py-8">
        {/*
          Paper:
          - mobile  : full-width, modest padding, no shadow (feels native)
          - sm+     : rounded card with shadow on warm canvas
          - lg+     : generous side padding like Google Docs
        */}
        <div className="w-full max-w-[860px] bg-white px-5 py-8 sm:rounded-sm sm:px-10 sm:py-12 sm:shadow-[0_1px_8px_rgba(0,0,0,0.08),0_4px_24px_rgba(0,0,0,0.04)] lg:px-16 lg:py-14">

          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Title — scales down on mobile */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Title"
            className="mb-3 w-full border-none bg-transparent text-3xl font-extrabold leading-tight tracking-tight text-gray-950 placeholder:text-gray-200 outline-none sm:text-4xl lg:text-[2.75rem]"
          />

          {/* Tags row */}
          <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-dashed border-gray-200 pb-6 lg:mb-10 lg:pb-7">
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
                  className="text-violet-400 transition-colors hover:text-violet-700"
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
              placeholder={tags.length === 0 ? 'Add tags… (Enter)' : 'Add tag…'}
              className="min-w-[100px] border-none bg-transparent text-sm text-gray-400 placeholder:text-gray-300 outline-none"
            />
          </div>

          {/* Editor */}
          <StoryEditor initialBlocks={initialBlocks} uploadFile={uploadFile} />
        </div>
      </div>
    </form>
  )
}
