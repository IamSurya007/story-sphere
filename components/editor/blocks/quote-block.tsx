'use client'

import { memo, useCallback } from 'react'
import type { ChangeEvent } from 'react'
import { getStyleClasses, type QuoteBlockData } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import { useContentEditable } from '../hooks/use-content-editable'

interface QuoteBlockProps {
  blockId: string
  data: QuoteBlockData
}

const QuoteBlock = memo(({ blockId, data }: QuoteBlockProps) => {
  const updateBlock = useEditorStore((state) => state.updateBlock)

  const handleChange = useCallback(
    (text: string) => updateBlock(blockId, { text }),
    [blockId, updateBlock]
  )

  const handleCiteChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      updateBlock(blockId, { cite: event.target.value })
    },
    [blockId, updateBlock]
  )

  const { callbackRef, handleInput, handleKeyDown, handleFocus, handlePaste } = useContentEditable({
    blockId,
    value: data.text,
    onChange: handleChange,
  })

  return (
    <div data-block-id={blockId} className="group relative py-2">
      <blockquote className="relative rounded-r-xl border-l-4 border-violet-400 bg-violet-50/60 py-4 pl-6 pr-4">
        <span className="absolute -top-2 left-4 text-4xl leading-none text-violet-200 select-none">
          &ldquo;
        </span>
        <div
          ref={callbackRef}
          contentEditable
          suppressContentEditableWarning
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onPaste={handlePaste}
          data-placeholder="Write a quote..."
          className={`
            relative min-h-[1.5em] w-full italic leading-relaxed text-gray-700 outline-none
            focus:empty:before:text-gray-300 focus:empty:before:not-italic
            focus:empty:before:content-[attr(data-placeholder)]
            ${getStyleClasses(data, 'text-lg', 'font-normal')}
          `}
        />
        <input
          className="mt-3 w-full border-none bg-transparent text-sm text-gray-400 placeholder:text-gray-300 outline-none"
          placeholder="— Source (optional)"
          value={data.cite ?? ''}
          onChange={handleCiteChange}
        />
      </blockquote>
    </div>
  )
})

QuoteBlock.displayName = 'QuoteBlock'

export default QuoteBlock
