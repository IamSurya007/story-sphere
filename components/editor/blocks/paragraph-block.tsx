'use client'

import { memo, useCallback } from 'react'
import type { ParagraphBlockData } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import { useContentEditable } from '../hooks/use-content-editable'

interface ParagraphBlockProps {
  blockId: string
  data: ParagraphBlockData
}

const ParagraphBlock = memo(({ blockId, data }: ParagraphBlockProps) => {
  const updateBlock = useEditorStore((state) => state.updateBlock)

  const handleChange = useCallback(
    (text: string) => updateBlock(blockId, { text }),
    [blockId, updateBlock]
  )

  const { callbackRef, handleInput, handleKeyDown } = useContentEditable({
    blockId,
    value: data.text,
    onChange: handleChange,
  })

  return (
    <div data-block-id={blockId} className="group relative px-16 py-1">
      <div
        ref={callbackRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        data-placeholder="Start writing, or press '/' for commands..."
        className="
          min-h-[1.5em] w-full text-lg leading-relaxed text-gray-800
          outline-none empty:before:text-gray-300 empty:before:content-[attr(data-placeholder)]
        "
      />
    </div>
  )
})

ParagraphBlock.displayName = 'ParagraphBlock'

export default ParagraphBlock
