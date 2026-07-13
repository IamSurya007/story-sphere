'use client'

import {
  useRef,
  useEffect,
  useCallback,
  type KeyboardEvent,
  type FocusEvent,
  type ClipboardEvent,
  type RefCallback,
} from 'react'
import { useEditorStore } from '@/stores/editor-store'
import { createBlock } from '@/lib/editor/types'
import { sanitizeHTML } from '@/lib/utils'

interface UseContentEditableOptions {
  blockId: string
  value: string
  onChange: (text: string) => void
  onEnter?: () => void
  onBackspaceOnEmpty?: () => void
  focusAtEnd?: boolean
}

/**
 * Shared hook for all contenteditable blocks.
 */
export function useContentEditable({
  blockId,
  value,
  onChange,
  onEnter,
  onBackspaceOnEmpty,
  focusAtEnd = true,
}: UseContentEditableOptions) {
  const divRef = useRef<HTMLDivElement | null>(null)

  const blocks = useEditorStore((s) => s.blocks)
  const focusBlockId = useEditorStore((s) => s.focusBlockId)
  const setFocusBlockId = useEditorStore((s) => s.setFocusBlockId)
  const insertBlockAfter = useEditorStore((s) => s.insertBlockAfter)
  const removeBlockAndFocusPrev = useEditorStore((s) => s.removeBlockAndFocusPrev)
  const setActiveBlockId = useEditorStore((s) => s.setActiveBlockId)

  // ─── Callback ref: sets initial text the moment the div mounts ──────────────
  const callbackRef = useCallback<RefCallback<HTMLDivElement>>(
    (el) => {
      divRef.current = el
      if (el && el.innerHTML !== value) {
        el.innerHTML = value
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [] // only run once on mount
  )

  // ─── Sync store → DOM on subsequent value changes ────────────────────────────
  useEffect(() => {
    const el = divRef.current
    if (!el) return
    if (document.activeElement === el) return
    if (el.innerHTML !== value) {
      el.innerHTML = value
    }
  }, [value])

  // ─── Programmatic focus ──────────────────────────────────────────────────────
  const focusCaretPosition = useEditorStore((s) => s.focusCaretPosition)

  useEffect(() => {
    if (focusBlockId !== blockId) return
    const el = divRef.current
    if (!el) return
    el.focus()
    const range = document.createRange()
    const sel = window.getSelection()
    range.selectNodeContents(el)
    
    // Respect store focus direction directive
    const collapseToStart = focusCaretPosition === 'start'
    range.collapse(collapseToStart)
    
    sel?.removeAllRanges()
    sel?.addRange(range)
    setFocusBlockId(null)
    setActiveBlockId(blockId)
  }, [focusBlockId, blockId, setFocusBlockId, setActiveBlockId, focusCaretPosition])

  // ─── Helpers ─────────────────────────────────────────────────────────────────
  const focusBlock = useCallback(
    (id: string, atEnd = true) => {
      const el = document.querySelector<HTMLElement>(
        `[data-block-id="${id}"] [contenteditable]`
      )
      if (!el) {
        setFocusBlockId(id)
        return
      }
      el.focus()
      const range = document.createRange()
      const sel = window.getSelection()
      range.selectNodeContents(el)
      range.collapse(!atEnd)
      sel?.removeAllRanges()
      sel?.addRange(range)
      setActiveBlockId(id)
    },
    [setFocusBlockId, setActiveBlockId]
  )

  const isCaretAtTop = () => {
    const el = divRef.current
    if (!el) return false
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return false
    const rangeRect = sel.getRangeAt(0).getBoundingClientRect()
    const elRect = el.getBoundingClientRect()
    return Math.abs(rangeRect.top - elRect.top) < 10
  }

  const isCaretAtBottom = () => {
    const el = divRef.current
    if (!el) return false
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return false
    const rangeRect = sel.getRangeAt(0).getBoundingClientRect()
    const elRect = el.getBoundingClientRect()
    return Math.abs(rangeRect.bottom - elRect.bottom) < 10
  }

  // ─── Input handler ───────────────────────────────────────────────────────────
  const handleInput = useCallback(() => {
    const el = divRef.current
    if (!el) return
    onChange(el.innerHTML)
  }, [onChange])

  // ─── Focus handler ───────────────────────────────────────────────────────────
  const handleFocus = useCallback((e: FocusEvent<HTMLDivElement>) => {
    setActiveBlockId(blockId)
  }, [blockId, setActiveBlockId])

  // ─── Paste handler ───────────────────────────────────────────────────────────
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

  // ─── Keyboard handler ─────────────────────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        if (onEnter) {
          onEnter()
        } else {
          const el = divRef.current
          if (el) {
            const sel = window.getSelection()
            if (sel && sel.rangeCount > 0) {
              const range = sel.getRangeAt(0)
              
              // 1. Get pre-caret HTML
              const preRange = range.cloneRange()
              preRange.selectNodeContents(el)
              preRange.setEnd(range.startContainer, range.startOffset)
              const containerLeft = document.createElement('div')
              containerLeft.appendChild(preRange.cloneContents())
              const leftHTML = containerLeft.innerHTML
              
              // 2. Get post-caret HTML
              const postRange = range.cloneRange()
              postRange.selectNodeContents(el)
              postRange.setStart(range.endContainer, range.endOffset)
              const containerRight = document.createElement('div')
              containerRight.appendChild(postRange.cloneContents())
              const rightHTML = containerRight.innerHTML
              
              // 3. Update current block with the left portion
              onChange(leftHTML)
              
              // 4. Insert new paragraph block with the right portion
              const newBlock = createBlock('paragraph', { text: rightHTML })
              insertBlockAfter(blockId, newBlock)
            } else {
              insertBlockAfter(blockId, createBlock('paragraph'))
            }
          } else {
            insertBlockAfter(blockId, createBlock('paragraph'))
          }
        }
        return
      }

      if (e.key === 'Backspace') {
        const isEmpty = !divRef.current?.innerText.trim()
        if (isEmpty) {
          e.preventDefault()
          if (onBackspaceOnEmpty) {
            onBackspaceOnEmpty()
          } else {
            removeBlockAndFocusPrev(blockId)
          }
          return
        }
      }

      if (e.key === 'ArrowUp' && isCaretAtTop()) {
        const index = blocks.findIndex((b) => b.id === blockId)
        if (index > 0) {
          e.preventDefault()
          focusBlock(blocks[index - 1].id, false)
        }
        return
      }

      if (e.key === 'ArrowDown' && isCaretAtBottom()) {
        const index = blocks.findIndex((b) => b.id === blockId)
        if (index < blocks.length - 1) {
          e.preventDefault()
          focusBlock(blocks[index + 1].id, true)
        }
        return
      }
    },
    [
      blockId,
      blocks,
      onEnter,
      onBackspaceOnEmpty,
      insertBlockAfter,
      removeBlockAndFocusPrev,
      focusBlock,
    ]
  )

  return { callbackRef, handleInput, handleKeyDown, handleFocus, handlePaste }
}
