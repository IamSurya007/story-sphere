'use client'

import { memo, useMemo } from 'react'
import { shallow } from 'zustand/shallow'
import { useEditorStore } from '@/stores/editor-store'
import ParagraphBlock from './blocks/paragraph-block'
import HeadingBlock from './blocks/heading-block'
import ImageBlock from './blocks/image-block'
import QuoteBlock from './blocks/quote-block'
import ListBlock from './blocks/list-block'

interface BlockRendererProps {
  blockId: string
}

const BlockRenderer = memo(({ blockId }: BlockRendererProps) => {
  const block = useEditorStore(
    useMemo(
      () => (state: ReturnType<typeof useEditorStore.getState>) =>
        state.blocks.find((item) => item.id === blockId),
      [blockId]
    ),
    shallow
  )

  if (!block) {
    return null
  }

  switch (block.type) {
    case 'paragraph':
      return <ParagraphBlock blockId={block.id} data={block.data} />
    case 'heading':
      return <HeadingBlock blockId={block.id} data={block.data} />
    case 'image':
      return <ImageBlock blockId={block.id} data={block.data} />
    case 'quote':
      return <QuoteBlock blockId={block.id} data={block.data} />
    case 'list':
      return <ListBlock blockId={block.id} data={block.data} />
    default:
      return null
  }
})

BlockRenderer.displayName = 'BlockRenderer'

export default BlockRenderer

