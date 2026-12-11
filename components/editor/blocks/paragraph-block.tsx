'use client'

import { memo, useCallback } from 'react'
import { createBlock, getStyleClasses, type BlockType, type ParagraphBlockData } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import { useContentEditable } from '../hooks/use-content-editable'

interface ParagraphBlockProps {
  blockId: string
  data: ParagraphBlockData
}

const ParagraphBlock = memo(({ blockId, data }: ParagraphBlockProps) => {
  const updateBlock = useEditorStore((state) => state.updateBlock)
  const changeBlockType = useEditorStore((state) => state.changeBlockType)
  const insertBlockAfter = useEditorStore((state) => state.insertBlockAfter)
  const setFocusBlockId = useEditorStore((state) => state.setFocusBlockId)

  // Markdown-style shortcuts typed at the start of a paragraph
  const applyShortcut = useCallback(
    (html: string) => {
      const text = html.replace(/&nbsp;/g, ' ')
      if (/^(\*\*\*|---|\* \* \*) $/.test(text)) {
        changeBlockType(blockId, 'divider')
        insertBlockAfter(blockId, createBlock('paragraph'))
        return true
      }
      const rules: { pattern: RegExp; type: BlockType; level?: 2 | 3 }[] = [
        { pattern: /^### /, type: 'heading', level: 3 },
        { pattern: /^##? /, type: 'heading', level: 2 },
        { pattern: /^(&gt;|>) /, type: 'quote' },
        { pattern: /^[-*] /, type: 'list' },
      ]
      for (const rule of rules) {
        const match = text.match(rule.pattern)
        if (!match) continue
        const rest = text.slice(match[0].length)
        changeBlockType(blockId, rule.type)
        if (rule.type === 'list') {
          updateBlock(blockId, { items: [rest] } as any)
        } else {
          updateBlock(blockId, { text: rest, ...(rule.level ? { level: rule.level } : {}) } as any)
        }
        setFocusBlockId(blockId)
        return true
      }
      return false
    },
    [blockId, changeBlockType, insertBlockAfter, setFocusBlockId, updateBlock]
  )

  const handleChange = useCallback(
    (text: string) => {
      if (applyShortcut(text)) return
      updateBlock(blockId, { text })
    },
    [applyShortcut, blockId, updateBlock]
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
