'use client'

import { memo, useCallback } from 'react'
import { getStyleClasses, type HeadingBlockData } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import { useContentEditable } from '../hooks/use-content-editable'

interface HeadingBlockProps {
  blockId: string
  data: HeadingBlockData
}

const HeadingBlock = memo(({ blockId, data }: HeadingBlockProps) => {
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

  const Tag = data.level === 3 ? 'h3' : 'h2'
  const placeholderText = data.level === 3 ? 'Heading 3' : 'Heading 2'
  const defaultSize = data.level === 3 ? 'text-2xl' : 'text-4xl'
  const defaultWeight = data.level === 3 ? 'font-bold' : 'font-extrabold'

  return (
    <div data-block-id={blockId} className="group relative py-1">
      <Tag>
        <div
          ref={callbackRef}
          contentEditable
          suppressContentEditableWarning
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onPaste={handlePaste}
          data-placeholder={placeholderText}
          className={`
            min-h-[1.2em] w-full leading-tight tracking-tight text-gray-900 outline-none
            focus:empty:before:font-extrabold focus:empty:before:text-gray-200
            focus:empty:before:content-[attr(data-placeholder)]
            ${getStyleClasses(data, defaultSize, defaultWeight)}
          `}
        />
      </Tag>
    </div>
  )
})

HeadingBlock.displayName = 'HeadingBlock'

export default HeadingBlock
