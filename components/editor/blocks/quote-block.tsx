'use client'

import { memo, useCallback } from 'react'
import type { ChangeEvent } from 'react'
import type { QuoteBlockData } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import BlockActions from '../toolbar/block-actions'

interface QuoteBlockProps {
  blockId: string
  data: QuoteBlockData
}

const QuoteBlock = memo(({ blockId, data }: QuoteBlockProps) => {
  const updateBlock = useEditorStore((state) => state.updateBlock)

  const handleQuoteChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      updateBlock(blockId, { text: event.target.value })
    },
    [blockId, updateBlock]
  )

  const handleCiteChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      updateBlock(blockId, { cite: event.target.value })
    },
    [blockId, updateBlock]
  )

  return (
    <div className="bg-white p-4">
      <BlockActions blockId={blockId} />
      <div className="mt-3 rounded-xl border-l-4 border-accent-400 bg-accent-50 p-4">
        <textarea
          className="w-full resize-none bg-transparent text-lg italic text-primary-900 focus:outline-none"
          placeholder="Add a quote..."
          rows={3}
          value={data.text}
          onChange={handleQuoteChange}
        />
        <input
          className="mt-3 w-full border-none bg-transparent text-sm text-primary-500 focus:outline-none"
          placeholder="Source (optional)"
          value={data.cite ?? ''}
          onChange={handleCiteChange}
        />
      </div>
    </div>
  )
})

QuoteBlock.displayName = 'QuoteBlock'

export default QuoteBlock

