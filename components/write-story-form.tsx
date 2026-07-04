'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'
import { useEditorStore } from '@/stores/editor-store'
import { createStory, updateStory, uploadStoryImage } from '@/app/actions/stories'
import { blocksToHTML } from '@/lib/editor/blocks-to-html'
import { htmlToBlocks } from '@/lib/editor/html-to-blocks'
import type { Block } from '@/lib/editor/types'
import Image from 'next/image'
import type { Story } from '@prisma/client'
import ImageCropperModal from './image-cropper-modal'
import StoryEditor from '@/components/editor/editor-container'
import {
  Globe,
  Lock,
  Tag,
  X,
  ImageIcon,
  Save,
  ArrowLeft,
  Loader2,
} from 'lucide-react'

interface WriteStoryFormProps {
  story?: Story
}

export function WriteStoryForm({ story }: WriteStoryFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(story?.title || '')
  const [tags, setTags] = useState<string[]>(story?.tags || [])
  const [tagInput, setTagInput] = useState('')
  const [visibility, setVisibility] = useState<'PRIVATE' | 'PUBLIC'>(
    story?.visibility || 'PRIVATE'
  )
  const [imageUrls, setImageUrls] = useState<string[]>(story?.imageUrls || [])
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [cropModalImage, setCropModalImage] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)

  const editorBlocks = useEditorStore((state) => state.blocks)
  const resetEditor = useEditorStore((state) => state.resetEditor)

  // Parse HTML → blocks on the client only (DOMParser is not available during SSR)
  const [initialBlocks, setInitialBlocks] = useState<Block[] | undefined>(undefined)
  useEffect(() => {
    if (story?.content) {
      setInitialBlocks(htmlToBlocks(story.content) as Block[])
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const closeCropper = useCallback(() => {
    setIsOpen(false)
    setCropModalImage(null)
  }, [])

  const handleAddTag = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      const value = event.currentTarget.value.trim().toLowerCase()
      if (event.key !== 'Enter' || !value) return
      event.preventDefault()
      setTags((prev) => (prev.includes(value) ? prev : [...prev, value]))
      setTagInput('')
    },
    []
  )

  const handleRemoveTag = useCallback((tagToRemove: string) => {
    setTags((prev) => prev.filter((tag) => tag !== tagToRemove))
  }, [])

  const handleCroppedImage = useCallback(
    async (blob: Blob) => {
      setUploading(true)
      setError('')
      closeCropper()
      try {
        const formData = new FormData()
        formData.append('file', blob)
        const result = await uploadStoryImage(formData)
        if (result.error) {
          setError(result.error)
        } else if (result.imageUrl) {
          setImageUrls((prev) => [...prev, result.imageUrl])
        }
      } catch {
        setError('Failed to upload image')
      } finally {
        setUploading(false)
        if (fileInputRef.current) fileInputRef.current.value = ''
      }
    },
    [closeCropper]
  )

  const handleImageUpload = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (!file) return
      setCropModalImage(URL.createObjectURL(file))
      setIsOpen(true)
    },
    []
  )

  const handleRemoveImage = useCallback((urlToRemove: string) => {
    setImageUrls((prev) => prev.filter((url) => url !== urlToRemove))
  }, [])

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      setError('')
      setSaving(true)
      try {
        const htmlContent = blocksToHTML(editorBlocks)
        if (!htmlContent.trim()) {
          setError('Please add some content before publishing.')
          setSaving(false)
          return
        }
        const formData = new FormData()
        formData.append('title', title)
        formData.append('content', htmlContent)
        formData.append('tags', JSON.stringify(tags))
        formData.append('visibility', visibility)
        formData.append('imageUrls', JSON.stringify(imageUrls))

        const result = story
          ? await updateStory(story.id, formData)
          : await createStory(formData)

        if (result.error) {
          setError(result.error)
        } else {
          resetEditor()
          const targetId = story?.id ?? ('storyId' in result ? result.storyId : undefined)
          router.push(targetId ? `/me/stories/${targetId}` : '/me')
          router.refresh()
        }
      } catch {
        setError('Failed to save story')
      } finally {
        setSaving(false)
      }
    },
    [editorBlocks, imageUrls, resetEditor, router, story, tags, title, visibility]
  )

  return (
    <>
      <form onSubmit={handleSubmit} className="flex flex-col gap-0">
        {/* ── Top action bar ─────────────────────────────────────────── */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-gray-100 bg-white/90 px-8 py-3 backdrop-blur-sm">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-gray-900"
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <div className="flex items-center gap-3">
            {/* Visibility toggle */}
            <div className="flex items-center rounded-full border border-gray-200 bg-gray-50 p-0.5">
              <button
                type="button"
                onClick={() => setVisibility('PRIVATE')}
                title="Private"
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  visibility === 'PRIVATE'
                    ? 'bg-white shadow-sm text-gray-800'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Lock size={12} />
                Private
              </button>
              <button
                type="button"
                onClick={() => setVisibility('PUBLIC')}
                title="Share anonymously"
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  visibility === 'PUBLIC'
                    ? 'bg-white shadow-sm text-gray-800'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Globe size={12} />
                Public
              </button>
            </div>

            {/* Save / Publish */}
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-full bg-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 active:scale-95"
            >
              {saving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              {saving ? 'Saving…' : story ? 'Update' : 'Publish'}
            </button>
          </div>
        </div>

        {/* ── Document area ──────────────────────────────────────────── */}
        <div className="mx-auto w-full max-w-3xl px-4 pt-10 pb-4">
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
            placeholder="Untitled story…"
            className="mb-2 w-full border-none bg-transparent text-5xl font-extrabold tracking-tight text-gray-900 placeholder:text-gray-200 outline-none"
          />

          {/* Tags inline below title */}
          <div className="mb-8 flex flex-wrap items-center gap-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700"
              >
                <Tag size={10} />
                {tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="text-violet-400 hover:text-violet-700 transition-colors"
                >
                  <X size={10} />
                </button>
              </span>
            ))}
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder={tags.length === 0 ? 'Add tags (press Enter)…' : 'Add tag…'}
              className="min-w-[140px] flex-1 border-none bg-transparent text-sm text-gray-500 placeholder:text-gray-300 outline-none"
            />
          </div>

          {/* Editor */}
          <StoryEditor initialBlocks={initialBlocks} />

          {/* Cover images */}
          <div className="mt-8">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={uploading}
              className="hidden"
              id="image-upload"
            />
            <label
              htmlFor="image-upload"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-dashed border-gray-300 px-4 py-2 text-sm text-gray-400 transition-colors hover:border-violet-400 hover:text-violet-600"
            >
              <ImageIcon size={15} />
              {uploading ? 'Uploading…' : 'Attach image'}
            </label>

            {imageUrls.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-3">
                {imageUrls.map((url) => (
                  <div key={url} className="group relative">
                    <Image
                      src={url}
                      alt="Story image"
                      width={200}
                      height={200}
                      className="h-28 w-full rounded-xl object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(url)}
                      className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </form>

      {cropModalImage && isOpen && (
        <ImageCropperModal
          image={cropModalImage}
          onClose={closeCropper}
          onCropComplete={(croppedBlob) => handleCroppedImage(croppedBlob)}
        />
      )}
    </>
  )
}
