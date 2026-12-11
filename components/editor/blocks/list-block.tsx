'use client'

import {
  memo,
  useCallback,
  useRef,
  useEffect,
  type KeyboardEvent,
  type ClipboardEvent,
} from 'react'
import type { ListBlockData } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import { createBlock, getStyleClasses } from '@/lib/editor/types'
import { sanitizeHTML } from '@/lib/utils'

interface ListBlockProps {
  blockId: string
  data: ListBlockData
}

const ListBlock = memo(({ blockId, data }: ListBlockProps) => {
  const updateBlock = useEditorStore((s) => s.updateBlock)
  const insertBlockAfter = useEditorStore((s) => s.insertBlockAfter)
  const removeBlockAndFocusPrev = useEditorStore((s) => s.removeBlockAndFocusPrev)
  const setActiveBlockId = useEditorStore((s) => s.setActiveBlockId)

  // Refs array for each list item
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])

  // Sync item refs length
  useEffect(() => {
    itemRefs.current = itemRefs.current.slice(0, data.items.length)
  }, [data.items.length])

  // Sync DOM value for each item
  useEffect(() => {
    data.items.forEach((item, i) => {
      const el = itemRefs.current[i]
      if (el && el.innerHTML !== item) {
        el.innerHTML = item
      }
    })
  }, [data.items])

  const handleItemInput = (index: number) => {
    const el = itemRefs.current[index]
    if (!el) return
    const updated = [...data.items]
    updated[index] = el.innerHTML
    updateBlock(blockId, { items: updated })
  }

  const focusItem = useCallback((index: number, atEnd = true) => {
    const el = itemRefs.current[index]
    if (!el) return
    el.focus()
    const range = document.createRange()
    const sel = window.getSelection()
    range.selectNodeContents(el)
    range.collapse(!atEnd)
    sel?.removeAllRanges()
    sel?.addRange(range)
  }, [])

  const handleFocus = useCallback(() => {
    setActiveBlockId(blockId)
  }, [blockId, setActiveBlockId])

  // Take focus when the editor asks for it (e.g. after the "- " shortcut)
  const focusBlockId = useEditorStore((s) => s.focusBlockId)
  const setFocusBlockId = useEditorStore((s) => s.setFocusBlockId)
  useEffect(() => {
    if (focusBlockId !== blockId) return
    focusItem(data.items.length - 1)
    setFocusBlockId(null)
    setActiveBlockId(blockId)
  }, [focusBlockId, blockId, data.items.length, focusItem, setFocusBlockId, setActiveBlockId])

  const handlePaste = useCallback((e: ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault()
    const html = e.clipboardData.getData('text/html')
    if (html) {
      const clean = sanitizeHTML(html)
      document.execCommand('insertHTML', false, clean)
    } else {
      const text = e.clipboardData.getData('text/plain')
      document.execCommand('insertText', false, text)
    }
  }, [])

  const handleItemKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>, index: number) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        const el = itemRefs.current[index]
        const currentText = el?.innerText ?? ''

        if (currentText.trim() === '' && index === data.items.length - 1) {
          // Last item is empty → exit list, create paragraph after block
          const updated = data.items.slice(0, -1)
          updateBlock(blockId, { items: updated.length ? updated : [''] })
          insertBlockAfter(blockId, createBlock('paragraph'))
          return
        }

        // Insert new empty item after current
        const updated = [...data.items]
        updated.splice(index + 1, 0, '')
        updateBlock(blockId, { items: updated })

        // Focus the new item after render
        requestAnimationFrame(() => focusItem(index + 1))
        return
      }

      if (e.key === 'Backspace') {
        const el = itemRefs.current[index]
        const isEmpty = !el?.innerText.trim()
        if (isEmpty) {
          e.preventDefault()
          if (data.items.length === 1) {
            // Only item — remove the whole block
            removeBlockAndFocusPrev(blockId)
            return
          }
          // Remove this item and focus previous
          const updated = data.items.filter((_, i) => i !== index)
          updateBlock(blockId, { items: updated })
          requestAnimationFrame(() => focusItem(Math.max(0, index - 1)))
          return
        }
      }

      if (e.key === 'ArrowUp' && index === 0) {
        // Let editor-level arrow handling happen (via data-block-id selector)
        return
      }
      if (e.key === 'ArrowDown' && index === data.items.length - 1) {
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        focusItem(index - 1)
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        focusItem(index + 1)
      }
    },
    [blockId, data.items, updateBlock, insertBlockAfter, removeBlockAndFocusPrev, focusItem]
  )

  return (
    <div data-block-id={blockId} className="group relative py-1">
      <ul className="space-y-0.5">
        {data.items.map((item, index) => (
          <li key={index} className="flex items-start gap-3">
            <span className="mt-[0.35em] h-2 w-2 flex-shrink-0 rounded-full bg-gray-400" />
            <div
              ref={(el) => { itemRefs.current[index] = el }}
              contentEditable
              suppressContentEditableWarning
              onInput={() => handleItemInput(index)}
              onKeyDown={(e) => handleItemKeyDown(e, index)}
              onFocus={handleFocus}
              onPaste={handlePaste}
              data-placeholder="List item"
              className={`
                min-h-[1.5em] flex-1 leading-relaxed text-gray-800 outline-none
                focus:empty:before:text-gray-300 focus:empty:before:content-[attr(data-placeholder)]
                ${getStyleClasses(data, 'text-lg', 'font-normal')}
              `}
            />
          </li>
        ))}
      </ul>
    </div>
  )
})

ListBlock.displayName = 'ListBlock'

export default ListBlock
