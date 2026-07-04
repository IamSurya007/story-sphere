'use client'

import { memo, useCallback } from 'react'
import type { HeadingBlockData } from '@/lib/editor/types'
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

  const { callbackRef, handleInput, handleKeyDown } = useContentEditable({
    blockId,
    value: data.text,
    onChange: handleChange,
  })

  const Tag = data.level === 3 ? 'h3' : 'h2'
  const placeholderText = data.level === 3 ? 'Heading 3' : 'Heading 2'
  const sizeClass = data.level === 3
    ? 'text-2xl font-bold'
    : 'text-4xl font-extrabold'

  return (
    <div data-block-id={blockId} className="group relative px-16 py-1">
      <Tag>
        <div
          ref={callbackRef}
          contentEditable
          suppressContentEditableWarning
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          data-placeholder={placeholderText}
          className={`
            ${sizeClass}
            min-h-[1.2em] w-full leading-tight tracking-tight text-gray-900
            outline-none empty:before:font-extrabold empty:before:text-gray-200
            empty:before:content-[attr(data-placeholder)]
          `}
        />
      </Tag>
    </div>
  )
})

HeadingBlock.displayName = 'HeadingBlock'

export default HeadingBlock
