'use client'

import { memo, useEffect, useRef, type KeyboardEvent } from 'react'
import { useEditorStore } from '@/stores/editor-store'
import { createBlock } from '@/lib/editor/types'

interface DividerBlockProps {
  blockId: string
}

/** Scene break. Click to select it, Backspace/Delete removes it, Enter adds a paragraph after. */
const DividerBlock = memo(({ blockId }: DividerBlockProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const isActive = useEditorStore((s) => s.activeBlockId === blockId)
  const focusBlockId = useEditorStore((s) => s.focusBlockId)
  const setActiveBlockId = useEditorStore((s) => s.setActiveBlockId)
  const setFocusBlockId = useEditorStore((s) => s.setFocusBlockId)
  const removeBlockAndFocusPrev = useEditorStore((s) => s.removeBlockAndFocusPrev)
  const insertBlockAfter = useEditorStore((s) => s.insertBlockAfter)

  // Arrow-key navigation from neighbouring blocks lands here
  useEffect(() => {
    if (focusBlockId !== blockId) return
    ref.current?.focus()
    setFocusBlockId(null)
    setActiveBlockId(blockId)
  }, [focusBlockId, blockId, setFocusBlockId, setActiveBlockId])

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault()
      removeBlockAndFocusPrev(blockId)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      insertBlockAfter(blockId, createBlock('paragraph'))
    }
  }

  return (
    <div data-block-id={blockId} className="py-3">
      <div
        ref={ref}
        tabIndex={0}
        role="separator"
        aria-label="Scene break"
        title="Scene break. Backspace to remove"
        onFocus={() => setActiveBlockId(blockId)}
        onClick={() => ref.current?.focus()}
        onKeyDown={handleKeyDown}
        className={`flex cursor-pointer select-none justify-center rounded-md py-2 text-xl tracking-[0.75em] text-gray-400 outline-none transition-colors ${
          isActive ? 'bg-violet-50 text-violet-500 ring-1 ring-violet-200' : 'hover:bg-gray-50'
        }`}
      >
        * * *
      </div>
    </div>
  )
})

DividerBlock.displayName = 'DividerBlock'

export default DividerBlock
