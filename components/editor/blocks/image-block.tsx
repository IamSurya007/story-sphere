'use client'

import { memo, useCallback } from 'react'
import type { ChangeEvent } from 'react'
import type { ImageBlockData } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import BlockActions from '../toolbar/block-actions'

interface ImageBlockProps {
  blockId: string
  data: ImageBlockData
}

const ImageBlock = memo(({ blockId, data }: ImageBlockProps) => {
  const updateBlock = useEditorStore((state) => state.updateBlock)

  const handleUrlChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      updateBlock(blockId, { url: event.target.value })
    },
    [blockId, updateBlock]
  )

  const handleCaptionChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      updateBlock(blockId, { caption: event.target.value })
    },
    [blockId, updateBlock]
  )

  return (
    <div className="bg-white p-4">
      <BlockActions blockId={blockId} />
      <div className="mt-3 space-y-3">
        {data.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={data.url}
            alt={data.caption || 'Story image'}
            className="h-64 w-full rounded-xl object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-primary-200 text-primary-400">
            Paste an image URL
          </div>
        )}
        <input
          className="w-full rounded-lg border border-primary-200 px-3 py-2 text-sm text-primary-900 focus:border-accent-300 focus:outline-none"
          placeholder="https://example.com/image.jpg"
          value={data.url}
          onChange={handleUrlChange}
        />
        <input
          className="w-full rounded-lg border border-primary-200 px-3 py-2 text-sm text-primary-900 focus:border-accent-300 focus:outline-none"
          placeholder="Caption (optional)"
          value={data.caption ?? ''}
          onChange={handleCaptionChange}
        />
      </div>
    </div>
  )
})

ImageBlock.displayName = 'ImageBlock'

export default ImageBlock

