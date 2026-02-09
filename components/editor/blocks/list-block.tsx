'use client'

import { memo, useCallback, useMemo } from 'react'
import type { ChangeEvent } from 'react'
import type { ListBlockData } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import BlockActions from '../toolbar/block-actions'

interface ListBlockProps {
  blockId: string
  data: ListBlockData
}

const ListBlock = memo(({ blockId, data }: ListBlockProps) => {
  const updateBlock = useEditorStore((state) => state.updateBlock)

  const handleItemsChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      const items = event.target.value.split('\n')
      updateBlock(blockId, { items })
    },
    [blockId, updateBlock]
  )

  const listValue = useMemo(() => data.items.join('\n'), [data.items])

  return (
    <div className="bg-white p-4">
      <BlockActions blockId={blockId} />
      <textarea
        className="mt-3 w-full resize-none rounded-lg border border-primary-200 bg-primary-50 px-3 py-2 text-primary-900 focus:border-accent-300 focus:outline-none"
        placeholder="List item per line"
        rows={4}
        value={listValue}
        onChange={handleItemsChange}
      />
    </div>
  )
})

ListBlock.displayName = 'ListBlock'

export default ListBlock

