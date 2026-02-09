'use client'

import { memo, useCallback } from 'react'
import type { ChangeEvent } from 'react'
import type { HeadingBlockData } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import BlockActions from '../toolbar/block-actions'

interface HeadingBlockProps {
  blockId: string
  data: HeadingBlockData
}

const HeadingBlock = memo(({ blockId, data }: HeadingBlockProps) => {
  const updateBlock = useEditorStore((state) => state.updateBlock)

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      updateBlock(blockId, { text: event.target.value })
    },
    [blockId, updateBlock]
  )

  const handleLevelChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      updateBlock(blockId, { level: Number(event.target.value) as 2 | 3 })
    },
    [blockId, updateBlock]
  )

  const Tag = data.level === 3 ? 'h3' : 'h2'

  return (
    <div className="bg-white p-4">
      <BlockActions blockId={blockId} />
      <div className="mt-3 flex flex-col gap-3">
        <Tag className="text-primary-900">
          <input
            className="w-full border-none bg-transparent text-3xl font-serif text-primary-900 focus:outline-none"
            placeholder="Heading"
            value={data.text}
            onChange={handleChange}
          />
        </Tag>
        <select
          className="w-32 rounded-md border border-primary-200 bg-primary-50 px-2 py-1 text-sm text-primary-700"
          value={data.level}
          onChange={handleLevelChange}
        >
          <option value={2}>Large</option>
          <option value={3}>Medium</option>
        </select>
      </div>
    </div>
  )
})

HeadingBlock.displayName = 'HeadingBlock'

export default HeadingBlock

