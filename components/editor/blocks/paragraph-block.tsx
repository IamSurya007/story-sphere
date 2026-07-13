'use client'

import { memo, useCallback } from 'react'
import { getStyleClasses, type ParagraphBlockData } from '@/lib/editor/types'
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

  const { callbackRef, handleInput, handleKeyDown, handleFocus, handlePaste } = useContentEditable({
    blockId,
    value: data.text,
    onChange: handleChange,
  })

  return (
    <div data-block-id={blockId} className="group relative py-1">
      <div
        ref={callbackRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onPaste={handlePaste}
        data-placeholder="Start writing, or press '/' for commands..."
        className={`
          min-h-[1.5em] w-full leading-relaxed text-gray-800 outline-none 
          focus:empty:before:text-gray-300 focus:empty:before:content-[attr(data-placeholder)]
          ${getStyleClasses(data, 'text-lg', 'font-normal')}
        `}
      />
    </div>
  )
})

ParagraphBlock.displayName = 'ParagraphBlock'

export default ParagraphBlock
