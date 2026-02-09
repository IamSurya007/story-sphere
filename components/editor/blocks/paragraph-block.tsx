'use client'

import { memo, useCallback } from 'react'
import type { ChangeEvent } from 'react'
import type { ParagraphBlockData } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import BlockActions from '../toolbar/block-actions'

interface ParagraphBlockProps {
  blockId: string
  data: ParagraphBlockData
}

const ParagraphBlock = memo(({ blockId, data }: ParagraphBlockProps) => {
  const updateBlock = useEditorStore((state) => state.updateBlock)

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      updateBlock(blockId, { text: event.target.value })
    },
    [blockId, updateBlock]
  )

  return (
    <div className="bg-white p-4">
      <BlockActions blockId={blockId} />
      <textarea
        className="mt-3 w-full resize-none rounded-lg border border-transparent bg-transparent p-0 text-lg text-primary-900 focus:border-accent-300 focus:outline-none"
        placeholder="Write something..."
        value={data.text}
        onChange={handleChange}
        rows={3}
      />
    </div>
  )
})

ParagraphBlock.displayName = 'ParagraphBlock'

export default ParagraphBlock

