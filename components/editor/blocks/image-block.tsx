'use client'

import { memo, useCallback, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent, SyntheticEvent } from 'react'
import type { ImageBlockData } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import { useEditorContext } from '../editor-container'
import { ImageIcon, Trash2, Upload, Link2, X, Loader2 } from 'lucide-react'

interface ImageBlockProps {
  blockId: string
  data: ImageBlockData
}

type Tab = 'upload' | 'url'

// The 4 width presets the user can choose from
const WIDTH_PRESETS = [25, 50, 75, 100] as const

const ImageBlock = memo(({ blockId, data }: ImageBlockProps) => {
  console.log('Rendering ImageBlock component details:', {
    blockId,
    url: data.url,
    urlType: typeof data.url,
    data
  })
  const updateBlock = useEditorStore((s) => s.updateBlock)
  const removeBlock = useEditorStore((s) => s.removeBlock)
  const { uploadFile } = useEditorContext()

  const [tab, setTab] = useState<Tab>('upload')
  const [urlInput, setUrlInput] = useState(data.url || '')
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [showResizeBar, setShowResizeBar] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── When the <img> loads, detect its natural width and set an initial widthPercent ─
  // This is exactly what Notion does: read naturalWidth, pick the appropriate preset.
  const handleImageLoad = useCallback(
    (e: SyntheticEvent<HTMLImageElement>) => {
      // Only auto-size if no widthPercent is already stored
      if (data.widthPercent) return
      const img = e.currentTarget
      const naturalW = img.naturalWidth
      // Column is ~672px (max-w-2xl). Pick the closest preset that fits naturally.
      let autoPercent: number
      if (naturalW <= 336) {
        autoPercent = 50   // small image → 50%
      } else if (naturalW <= 504) {
        autoPercent = 75   // medium image → 75%
      } else {
        autoPercent = 100  // large/wide image → full width
      }
      updateBlock(blockId, { widthPercent: autoPercent })
    },
    [blockId, data.widthPercent, updateBlock]
  )

  // ── Upload a file directly ────────────────────────────────────────────────────
  const handleFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        setUploadError('Please select an image file.')
        return
      }
      if (file.size > 5 * 1024 * 1024) {
        setUploadError('Image must be smaller than 5 MB.')
        return
      }
      setUploading(true)
      setUploadError('')
      try {
        const url = await uploadFile(file)
        if (url) {
          updateBlock(blockId, { url })
        } else {
          setUploadError('Upload failed. Please try again.')
        }
      } catch {
        setUploadError('Upload failed. Please try again.')
      } finally {
        setUploading(false)
      }
    },
    [blockId, updateBlock, uploadFile]
  )

  const handleFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFile(file)
      e.target.value = ''
    },
    [handleFile]
  )

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      setDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  // ── URL embed ────────────────────────────────────────────────────────────────
  const handleUrlConfirm = useCallback(() => {
    const trimmed = urlInput.trim()
    if (trimmed) updateBlock(blockId, { url: trimmed })
  }, [blockId, updateBlock, urlInput])

  // ── Preview state ─────────────────────────────────────────────────────────────
  if (data.url) {
    const w = data.widthPercent ?? 100
    return (
      <div
        data-block-id={blockId}
        className="group relative py-3"
        onMouseEnter={() => setShowResizeBar(true)}
        onMouseLeave={() => setShowResizeBar(false)}
      >
        <figure style={{ width: `${w}%` }} className="relative mx-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={data.url}
            alt={data.caption || ''}
            onLoad={handleImageLoad}
            className="w-full rounded-xl object-contain"
          />

          {/* Width resize presets — appears on hover above image */}
          {showResizeBar && (
            <div className="absolute -top-9 left-1/2 -translate-x-1/2 flex items-center gap-0.5 rounded-lg bg-gray-900/90 px-1.5 py-1 backdrop-blur-sm shadow-lg">
              {WIDTH_PRESETS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => updateBlock(blockId, { widthPercent: pct })}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    w === pct
                      ? 'bg-white text-gray-900'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {pct}%
                </button>
              ))}
              <div className="mx-1 h-3 w-px bg-gray-600" />
              {/* Replace */}
              <button
                type="button"
                title="Replace image"
                onClick={() => { updateBlock(blockId, { url: '', widthPercent: undefined }); setUrlInput('') }}
                className="rounded p-0.5 text-gray-300 hover:text-white transition-colors"
              >
                <Upload size={12} />
              </button>
              {/* Delete */}
              <button
                type="button"
                title="Remove block"
                onClick={() => removeBlock(blockId)}
                className="rounded p-0.5 text-gray-300 hover:text-red-400 transition-colors"
              >
                <Trash2 size={12} />
              </button>
            </div>
          )}

          {/* Caption */}
          <figcaption>
            <input
              value={data.caption ?? ''}
              onChange={(e) => updateBlock(blockId, { caption: e.target.value })}
              placeholder="Add a caption…"
              className="mt-2 w-full border-none bg-transparent text-center text-sm text-gray-400 placeholder:text-gray-300 outline-none"
            />
          </figcaption>
        </figure>
      </div>
    )
  }

  // ── Empty / uploading state ───────────────────────────────────────────────────
  return (
    <div
      data-block-id={blockId}
      style={{
        background: 'yellow',
        border: '4px solid red',
        minHeight: '200px',
        padding: '16px',
        margin: '8px 0',
        borderRadius: '8px',
        position: 'relative',
        zIndex: 9999,
      }}
    >
      <p style={{ color: 'red', fontWeight: 'bold', marginBottom: '8px' }}>IMAGE BLOCK DEBUG</p>
      <button
        type="button"
        onClick={() => removeBlock(blockId)}
        className="absolute -right-2 -top-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-50 hover:text-red-500 shadow-sm"
      >
        <X size={12} />
      </button>

      <div className="overflow-hidden rounded-2xl border border-gray-200 shadow-sm bg-white">
        {/* Tabs */}
        <div className="flex border-b border-gray-100 bg-gray-50">
          {(['upload', 'url'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium transition-colors ${
                tab === t
                  ? 'border-b-2 border-violet-500 bg-white text-violet-600 -mb-px'
                  : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              {t === 'upload' ? <Upload size={12} /> : <Link2 size={12} />}
              {t === 'upload' ? 'Upload' : 'Embed link'}
            </button>
          ))}
        </div>

        {/* Upload tab */}
        {tab === 'upload' && (
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-3 px-8 py-12 transition-colors ${
              uploading ? 'cursor-wait bg-violet-50' : dragging ? 'bg-violet-50' : 'bg-white hover:bg-gray-50'
            }`}
          >
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-colors ${
              dragging || uploading ? 'bg-violet-100' : 'bg-gray-100'
            }`}>
              {uploading
                ? <Loader2 size={22} className="animate-spin text-violet-500" />
                : <ImageIcon size={22} className={dragging ? 'text-violet-500' : 'text-gray-400'} />
              }
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">
                {uploading ? 'Uploading…' : dragging ? 'Drop to upload' : 'Click to upload or drag & drop'}
              </p>
              {!uploading && (
                <p className="mt-0.5 text-xs text-gray-400">PNG, JPG, GIF, WebP · max 5 MB</p>
              )}
            </div>
            {uploadError && <p className="text-xs text-red-500">{uploadError}</p>}
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </div>
        )}

        {/* URL tab */}
        {tab === 'url' && (
          <div className="flex items-center gap-2 bg-white p-4">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleUrlConfirm()}
              placeholder="Paste an image URL…"
              className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-300 outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-400"
            />
            <button
              type="button"
              onClick={handleUrlConfirm}
              className="shrink-0 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
            >
              Embed
            </button>
          </div>
        )}
      </div>
    </div>
  )
})

ImageBlock.displayName = 'ImageBlock'

export default ImageBlock
