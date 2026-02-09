'use client'

import {useState, useRef, useMemo, useCallback, useEffect} from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { shallow } from 'zustand/shallow'
import { createStory, updateStory, uploadStoryImage } from '@/app/actions/stories'
import { blocksToHTML } from '@/lib/editor/blocks-to-html'
import { htmlToBlocks } from '@/lib/editor/html-to-blocks'
import type { Block } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import Image from 'next/image'
import type { Story } from '@prisma/client'
import ImageCropperModal from './image-cropper-modal';
import StoryEditor from '@/components/editor/editor-container';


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
  const [cropModalImage, setCropModalImage] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const editorBlocks = useEditorStore((state) => state.blocks, shallow)
  const resetEditor = useEditorStore((state) => state.resetEditor)

  const initialBlocks = useMemo<Block[] | undefined>(
    () => (story?.content ? htmlToBlocks(story.content) : undefined),
    [story?.content]
  )

    useEffect(() => {
        console.log('initial components:', initialBlocks)
    }, []);

  const closeCropper = useCallback(() => {
    setIsOpen(false);
    setCropModalImage(null);
  }, [])

  const handleAddTag = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      const value = event.currentTarget.value.trim().toLowerCase()
      if (event.key !== 'Enter' || !value) {
        return
      }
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
      } catch (err) {
        setError('Failed to upload image')
      } finally {
        setUploading(false)
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      }
    },
    [closeCropper]
  )

  const handleImageUpload = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (!file) return
      setCropModalImage(URL.createObjectURL(file));
      setIsOpen(true);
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
          const targetId = story?.id ?? result.storyId
          router.push(targetId ? `/me/stories/${targetId}` : '/me')
          router.refresh()
        }
      } catch (err) {
        setError('Failed to save story')
      } finally {
        setSaving(false)
      }
    },
    [editorBlocks, imageUrls, resetEditor, router, story, tags, title, visibility]
  )

  return (
    <>
      <form className="space-y-6" onSubmit={handleSubmit}>
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="title"
            className="mb-2 block text-sm font-medium text-primary-700"
          >
            Title
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            className="w-full rounded-lg border border-primary-300 px-4 py-3 text-xl text-primary-900 outline-none transition-all focus:border-accent-500 focus:ring-2 focus:ring-accent-500"
            placeholder="Give your story a title..."
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-primary-700">
            Your Story
          </label>
          <StoryEditor initialBlocks={initialBlocks} />
        </div>

        <div>
          <label
            htmlFor="tags"
            className="mb-2 block text-sm font-medium text-primary-700"
          >
            Tags
          </label>
          <input
            id="tags"
            type="text"
            value={tagInput}
            onChange={(event) => setTagInput(event.target.value)}
            onKeyDown={handleAddTag}
            className="w-full rounded-lg border border-primary-300 px-4 py-3 text-primary-900 outline-none transition-all focus:border-accent-500 focus:ring-2 focus:ring-accent-500"
            placeholder="Add tags (press Enter to add)"
          />
          {tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-2 rounded-full bg-primary-100 px-3 py-1 text-sm text-primary-700"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="text-primary-500 transition-colors hover:text-primary-900"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-primary-700">
            Images
          </label>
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
            className="inline-block cursor-pointer rounded-lg border-2 border-dashed border-primary-300 px-4 py-2 text-primary-700 transition-colors hover:bg-primary-50"
          >
            {uploading ? 'Uploading...' : 'Add Image'}
          </label>
          {imageUrls.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
              {imageUrls.map((url) => (
                <div key={url} className="group relative">
                  <Image
                    src={url}
                    alt="Story image"
                    width={200}
                    height={200}
                    className="h-32 w-full rounded-lg object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(url)}
                    className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-primary-700">
            Visibility
          </label>
          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="radio"
                name="visibility"
                value="PRIVATE"
                checked={visibility === 'PRIVATE'}
                onChange={(event) => setVisibility(event.target.value as 'PRIVATE')}
                className="h-4 w-4 text-accent-600 focus:ring-accent-500"
              />
              <div>
                <div className="font-medium text-primary-900">Private</div>
                <div className="text-sm text-primary-600">
                  Only you can see this story
                </div>
              </div>
            </label>
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="radio"
                name="visibility"
                value="PUBLIC"
                checked={visibility === 'PUBLIC'}
                onChange={(event) => setVisibility(event.target.value as 'PUBLIC')}
                className="h-4 w-4 text-accent-600 focus:ring-accent-500"
              />
              <div>
                <div className="font-medium text-primary-900">Public (Anonymous)</div>
                <div className="text-sm text-primary-600">
                  Share in community feed without revealing your identity
                </div>
              </div>
            </label>
          </div>
        </div>

        <div className="flex gap-4 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-accent-600 px-6 py-3 font-medium text-white shadow-sm transition-colors hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Saving...' : story ? 'Update Story' : 'Publish Story'}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-lg border border-primary-300 px-6 py-3 font-medium text-primary-700 transition-colors hover:bg-primary-50"
          >
            Cancel
          </button>
        </div>
      </form>
      {(cropModalImage && isOpen) && (
          <ImageCropperModal
            image={cropModalImage}
            onClose={closeCropper}
            onCropComplete={(croppedBlob) => handleCroppedImage(croppedBlob)}
        />

      )}
    </>
  )
}


