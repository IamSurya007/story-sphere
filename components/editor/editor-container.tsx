'use client'

import { memo, useCallback, useEffect, useRef } from 'react'
import type { Block } from '@/lib/editor/types'
import { getInitialBlocks } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import BlockRenderer from './block-renderer'
import EditorToolbar from './toolbar/editor-toolbar'

interface EditorContainerProps {
  initialBlocks?: Block[]
}

function EditorContainerInner({ initialBlocks }: EditorContainerProps) {
  const blocks = useEditorStore((state) => state.blocks)
  const setBlocks = useEditorStore((state) => state.setBlocks)
  const resetEditor = useEditorStore((state) => state.resetEditor)

  // Track the last initialBlocks reference we've loaded so we can detect
  // when the parent finally parses the HTML and passes real blocks in.
  const loadedForRef = useRef<Block[] | undefined | null>(null)

  useEffect(() => {
    // Re-run whenever initialBlocks reference changes.
    // On the edit page flow:
    //   1. First render: initialBlocks = undefined  → load default empty block
    //   2. After client-side htmlToBlocks: initialBlocks = [...parsed blocks] → load them
    if (loadedForRef.current === initialBlocks) return
    loadedForRef.current = initialBlocks
    setBlocks(initialBlocks?.length ? initialBlocks : getInitialBlocks())
  }, [initialBlocks, setBlocks])

  useEffect(() => {
    return () => {
      resetEditor()
    }
  }, [resetEditor])

  const renderBlock = useCallback(
    (block: Block) => <BlockRenderer key={block.id} blockId={block.id} />,
    []
  )

  return (
    <div className="relative min-h-[70vh] w-full rounded-2xl border border-gray-100 bg-white shadow-sm">
      {/* Sticky toolbar at the top */}
      <div className="sticky top-0 z-10 rounded-t-2xl border-b border-gray-100 bg-white/90 backdrop-blur-sm">
        <EditorToolbar />
      </div>

      {/* Document body */}
      <div className="mx-auto w-full max-w-3xl py-8">
        {blocks.map(renderBlock)}

        {/* Clickable dead zone at bottom to focus last block */}
        <div
          className="h-24 cursor-text"
          onClick={() => {
            const lastBlock = blocks[blocks.length - 1]
            if (!lastBlock) return
            const el = document.querySelector<HTMLElement>(
              `[data-block-id="${lastBlock.id}"] [contenteditable]`
            )
            el?.focus()
          }}
        />
      </div>
    </div>
  )
}

const EditorContainer = memo(EditorContainerInner)
EditorContainer.displayName = 'EditorContainer'

export default EditorContainer
