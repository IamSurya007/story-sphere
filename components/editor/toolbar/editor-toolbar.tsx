'use client'

import { memo, useCallback, useMemo } from 'react'
import { useEditorStore } from '@/stores/editor-store'
import { createBlock } from '@/lib/editor/types'

const EditorToolbar = memo(() => {
  const addBlock = useEditorStore((state) => state.addBlock)
  const resetEditor = useEditorStore((state) => state.resetEditor)

  const handleAddParagraph = useCallback(
    () => addBlock(createBlock('paragraph')),
    [addBlock]
  )
  const handleAddHeading = useCallback(
    () => addBlock(createBlock('heading')),
    [addBlock]
  )
  const handleAddImage = useCallback(
    () => addBlock(createBlock('image')),
    [addBlock]
  )
  const handleAddQuote = useCallback(
    () => addBlock(createBlock('quote')),
    [addBlock]
  )
  const handleAddList = useCallback(
    () => addBlock(createBlock('list')),
    [addBlock]
  )
  const handleReset = useCallback(() => resetEditor(), [resetEditor])

  const toolbarButtons = useMemo(
    () => [
      { label: 'Paragraph', handler: handleAddParagraph },
      { label: 'Heading', handler: handleAddHeading },
      { label: 'Image', handler: handleAddImage },
      { label: 'Quote', handler: handleAddQuote },
      { label: 'List', handler: handleAddList },
    ],
    [
      handleAddHeading,
      handleAddImage,
      handleAddList,
      handleAddParagraph,
      handleAddQuote,
    ]
  )

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-primary-100 bg-primary-50 px-4 py-3">
      {toolbarButtons.map((button) => (
        <button
          key={button.label}
          type="button"
          onClick={button.handler}
          className="rounded-full border border-primary-200 px-3 py-1 text-sm text-primary-700 transition-colors hover:border-accent-400 hover:text-accent-600"
        >
          {button.label}
        </button>
      ))}
      <div className="ml-auto">
        <button
          type="button"
          onClick={handleReset}
          className="rounded-md border border-transparent px-3 py-1 text-sm text-primary-500 transition-colors hover:border-primary-200 hover:text-primary-800"
        >
          Reset
        </button>
      </div>
    </div>
  )
})

EditorToolbar.displayName = 'EditorToolbar'

export default EditorToolbar

