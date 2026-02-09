'use client'

import { memo, useCallback } from 'react'
import { useEditorStore } from '@/stores/editor-store'

interface BlockActionsProps {
  blockId: string
}

const BlockActions = memo(({ blockId }: BlockActionsProps) => {
  const moveUp = useEditorStore((state) => state.moveBlockUp)
  const moveDown = useEditorStore((state) => state.moveBlockDown)
  const remove = useEditorStore((state) => state.removeBlock)

  const handleMoveUp = useCallback(() => moveUp(blockId), [blockId, moveUp])
  const handleMoveDown = useCallback(
    () => moveDown(blockId),
    [blockId, moveDown]
  )
  const handleRemove = useCallback(() => remove(blockId), [blockId, remove])

  return (
    <div className="flex items-center gap-2 text-xs text-primary-400">
      <button
        type="button"
        onClick={handleMoveUp}
        className="rounded-md border border-transparent px-2 py-1 transition-colors hover:border-primary-200 hover:text-primary-700"
      >
        Up
      </button>
      <button
        type="button"
        onClick={handleMoveDown}
        className="rounded-md border border-transparent px-2 py-1 transition-colors hover:border-primary-200 hover:text-primary-700"
      >
        Down
      </button>
      <button
        type="button"
        onClick={handleRemove}
        className="rounded-md border border-transparent px-2 py-1 text-red-500 transition-colors hover:border-red-200"
      >
        Remove
      </button>
    </div>
  )
})

BlockActions.displayName = 'BlockActions'

export default BlockActions

