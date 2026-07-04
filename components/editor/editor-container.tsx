'use client'

import { createContext, useContext, memo, useCallback, useEffect, useRef } from 'react'
import type { Block } from '@/lib/editor/types'
import { getInitialBlocks } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import BlockRenderer from './block-renderer'
import EditorToolbar from './toolbar/editor-toolbar'

// ── Context so image blocks can upload without prop-drilling ──────────────────
interface EditorContextValue {
  uploadFile: (file: File) => Promise<string | null>
}

const defaultUpload = async (_file: File): Promise<string | null> => null

export const EditorContext = createContext<EditorContextValue>({
  uploadFile: defaultUpload,
})

export const useEditorContext = () => useContext(EditorContext)

interface EditorContainerProps {
  initialBlocks?: Block[]
  /** Receives a File, uploads it, returns the public URL or null on error */
  uploadFile?: (file: File) => Promise<string | null>
}

function EditorContainerInner({
  initialBlocks,
  uploadFile = defaultUpload,
}: EditorContainerProps) {
  const blocks = useEditorStore((state) => state.blocks)
  const setBlocks = useEditorStore((state) => state.setBlocks)
  const resetEditor = useEditorStore((state) => state.resetEditor)
  const loadedForRef = useRef<Block[] | undefined | null>(null)

  useEffect(() => {
    if (loadedForRef.current === initialBlocks) return
    loadedForRef.current = initialBlocks
    setBlocks(initialBlocks?.length ? initialBlocks : getInitialBlocks())
  }, [initialBlocks, setBlocks])

  useEffect(() => {
    return () => { resetEditor() }
  }, [resetEditor])

  const renderBlock = useCallback(
    (block: Block) => <BlockRenderer key={block.id} blockId={block.id} />,
    []
  )

  return (
    <EditorContext.Provider value={{ uploadFile }}>
      <div className="relative w-full">
        {/* Toolbar — sticky below the top action bar */}
        <div className="sticky top-[53px] z-10 -mx-6 mb-2 border-b border-gray-100 bg-white/95 px-6 backdrop-blur-sm">
          <EditorToolbar />
        </div>

        {/* Blocks */}
        <div className="relative">
          {blocks.map(renderBlock)}

          {/* Dead zone — click to focus last block */}
          <div
            className="h-32 cursor-text"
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
    </EditorContext.Provider>
  )
}

const EditorContainer = memo(EditorContainerInner)
EditorContainer.displayName = 'EditorContainer'

export default EditorContainer
