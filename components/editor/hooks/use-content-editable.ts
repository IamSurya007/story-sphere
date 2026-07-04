'use client'

import {
  useRef,
  useEffect,
  useCallback,
  type KeyboardEvent,
  type RefCallback,
} from 'react'
import { useEditorStore } from '@/stores/editor-store'
import { createBlock } from '@/lib/editor/types'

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
 * Handles:
 *  - two-way sync between store text and DOM (via callback ref for initial value)
 *  - Enter  → insert new paragraph block after this one
 *  - Backspace on empty block → remove block and focus previous
 *  - ArrowUp/Down at edges → move focus to adjacent block
 *  - Programmatic focus via focusBlockId in store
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

  // ─── Callback ref: sets initial text the moment the div mounts ──────────────
  // This is the fix for Bug 3: useEffect runs after paint, but a callback ref
  // fires synchronously when the element is inserted into the DOM, guaranteeing
  // the initial value is always visible even on the very first render.
  const callbackRef = useCallback<RefCallback<HTMLDivElement>>(
    (el) => {
      divRef.current = el
      if (el && el.innerText !== value) {
        el.innerText = value
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [] // only run once on mount — subsequent updates handled by the effect below
  )

  // ─── Sync store → DOM on subsequent value changes ────────────────────────────
  // Skips the update if the div is currently focused (user is typing),
  // to avoid clobbering the cursor position.
  useEffect(() => {
    const el = divRef.current
    if (!el) return
    // Don't overwrite while the user is typing in this exact element
    if (document.activeElement === el) return
    if (el.innerText !== value) {
      el.innerText = value
    }
  }, [value])

  // ─── Programmatic focus ──────────────────────────────────────────────────────
  useEffect(() => {
    if (focusBlockId !== blockId) return
    const el = divRef.current
    if (!el) return
    el.focus()
    const range = document.createRange()
    const sel = window.getSelection()
    range.selectNodeContents(el)
    range.collapse(!focusAtEnd) // false = end, true = start
    sel?.removeAllRanges()
    sel?.addRange(range)
    setFocusBlockId(null)
  }, [focusBlockId, blockId, setFocusBlockId, focusAtEnd])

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
    },
    [setFocusBlockId]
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
    onChange(el.innerText)
  }, [onChange])

  // ─── Keyboard handler ─────────────────────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        if (onEnter) {
          onEnter()
        } else {
          insertBlockAfter(blockId, createBlock('paragraph'))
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

  return { callbackRef, handleInput, handleKeyDown }
}
