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
import {
  createStory,
  updateStory,
  uploadStoryImage,
} from '@/app/actions/stories'
import { blocksToHTML } from '@/lib/editor/blocks-to-html'
import { htmlToBlocks } from '@/lib/editor/html-to-blocks'
import type { Block } from '@/lib/editor/types'
import type { Story } from '@prisma/client'
import StoryEditor from '@/components/editor/editor-container'
import {
  Eye,
  EyeOff,
  Save,
  ArrowLeft,
  Loader2,
  X,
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

  // word count derived from store
  const editorBlocks = useEditorStore((s) => s.blocks)
  const resetEditor = useEditorStore((s) => s.resetEditor)
  const wordCount = editorBlocks.reduce((acc, b) => {
    if ('text' in b.data && typeof (b.data as { text?: string }).text === 'string') {
      const words = (b.data as { text: string }).text.trim().split(/\s+/).filter(Boolean)
      return acc + words.length
    }
    if ('items' in b.data) {
      const words = (b.data as { items: string[] }).items
        .join(' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
      return acc + words.length
    }
    return acc
  }, 0)

  // Parse HTML → blocks on client (DOMParser is not available during SSR)
  const [initialBlocks, setInitialBlocks] = useState<Block[] | undefined>(undefined)
  useEffect(() => {
    if (story?.content) {
      setInitialBlocks(htmlToBlocks(story.content) as Block[])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Direct upload (no crop) ─────────────────────────────────────────────────
  const uploadFile = useCallback(async (file: File): Promise<string | null> => {
    const fd = new FormData()
    fd.append('file', file)
    const result = await uploadStoryImage(fd)
    if (result.error) {
      setError(result.error)
      return null
    }
    return result.imageUrl ?? null
  }, [])

  // ── Tags ─────────────────────────────────────────────────────────────────────
  const handleAddTag = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    const value = e.currentTarget.value.trim().toLowerCase()
    if (e.key !== 'Enter' || !value) return
    e.preventDefault()
    setTags((prev) => (prev.includes(value) ? prev : [...prev, value]))
    setTagInput('')
  }, [])

  const handleRemoveTag = useCallback(
    (tag: string) => setTags((prev) => prev.filter((t) => t !== tag)),
    []
  )

  // ── Submit ───────────────────────────────────────────────────────────────────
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

        const result = story
          ? await updateStory(story.id, fd)
          : await createStory(fd)

        if (result.error) {
          setError(result.error)
        } else {
          resetEditor()
          const targetId =
            story?.id ?? ('storyId' in result ? result.storyId : undefined)
          router.push(targetId ? `/story/${targetId}` : '/me')
          router.refresh()
        }
      } catch {
        setError('Failed to save story')
      } finally {
        setSaving(false)
      }
    },
    [editorBlocks, resetEditor, router, story, tags, title, visibility]
  )

  return (
    <form onSubmit={handleSubmit} className="flex flex-col min-h-screen">
      {/* ── Sticky top action bar ───────────────────────────────────────────── */}
      <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-gray-100 bg-white/95 px-6 py-2.5 backdrop-blur-sm">
        {/* Left: back + doc name */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex shrink-0 items-center text-gray-400 transition-colors hover:text-gray-800"
          >
            <ArrowLeft size={16} />
          </button>
          <span className="max-w-xs truncate text-sm text-gray-400">
            {title || 'Untitled story'}
          </span>
        </div>

        {/* Center: word count */}
        <span className="hidden text-xs tabular-nums text-gray-300 sm:block">
          {wordCount} {wordCount === 1 ? 'word' : 'words'}
        </span>

        {/* Right: visibility + publish */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center rounded-full border border-gray-200 bg-gray-50 p-0.5">
            <button
              type="button"
              onClick={() => setVisibility('PRIVATE')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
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
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                visibility === 'PUBLIC'
                  ? 'bg-white text-gray-800 shadow-sm'
                  : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <Eye size={11} />
              Public
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-full bg-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 active:scale-95"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? 'Saving…' : story ? 'Update' : 'Publish'}
          </button>
        </div>
      </div>

      {/* ── Document area ───────────────────────────────────────────────────── */}
      <div className="mx-auto w-full max-w-2xl flex-1 px-6 pb-20 pt-12">
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Title */}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          placeholder="Untitled…"
          className="mb-4 w-full border-none bg-transparent text-[2.6rem] font-extrabold leading-tight tracking-tight text-gray-900 placeholder:text-gray-200 outline-none"
        />

        {/* Tags row + separator */}
        <div className="mb-10 flex flex-wrap items-center gap-2 border-b border-gray-100 pb-6">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700"
            >
              {tag}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                className="text-violet-400 hover:text-violet-700"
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
            placeholder={tags.length === 0 ? '+ Add tags (press Enter)…' : '+ tag'}
            className="border-none bg-transparent text-sm text-gray-400 placeholder:text-gray-300 outline-none"
          />
        </div>

        {/* Editor */}
        <StoryEditor initialBlocks={initialBlocks} uploadFile={uploadFile} />
      </div>
    </form>
  )
}
