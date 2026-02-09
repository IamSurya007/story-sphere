'use client'

import { create } from 'zustand'
import type { Block, BlockDataMap, BlockType } from '@/lib/editor/types'
import { createBlock, getInitialBlocks } from '@/lib/editor/types'

interface EditorState {
  blocks: Block[]
  addBlock: (block: Block) => void
  updateBlock: <Type extends BlockType>(
    id: string,
    data: Partial<BlockDataMap[Type]>
  ) => void
  removeBlock: (id: string) => void
  moveBlockUp: (id: string) => void
  moveBlockDown: (id: string) => void
  resetEditor: () => void
  setBlocks: (blocks: Block[]) => void
  addAIParagraph: (text: string) => void
  rewriteBlock: (id: string, text: string) => void
  expandBlock: (id: string) => void
}

const swapBlocks = (list: Block[], sourceIndex: number, targetIndex: number) => {
  const updated = [...list]
  const [removed] = updated.splice(sourceIndex, 1)
  updated.splice(targetIndex, 0, removed)
  return updated
}

export const useEditorStore = create<EditorState>((set, get) => ({
  blocks: getInitialBlocks(),

  addBlock: (block) =>
    set((state) => ({
      blocks: [...state.blocks, block],
    })),

  updateBlock: (id, data) =>
    set((state) => ({
      blocks: state.blocks.map((block) =>
        block.id === id
          ? {
              ...block,
              data: {
                ...block.data,
                ...data,
              },
            }
          : block
      ),
    })),

  removeBlock: (id) =>
    set((state) => ({
      blocks: state.blocks.filter((block) => block.id !== id),
    })),

  moveBlockUp: (id) =>
    set((state) => {
      const index = state.blocks.findIndex((block) => block.id === id)
      if (index <= 0) return state
      return {
        blocks: swapBlocks(state.blocks, index, index - 1),
      }
    }),

  moveBlockDown: (id) =>
    set((state) => {
      const index = state.blocks.findIndex((block) => block.id === id)
      if (index === -1 || index === state.blocks.length - 1) return state
      return {
        blocks: swapBlocks(state.blocks, index, index + 1),
      }
    }),

  resetEditor: () => set({ blocks: getInitialBlocks() }),

  setBlocks: (blocks) =>
    set({
      blocks: blocks.length ? blocks : getInitialBlocks(),
    }),

  addAIParagraph: (text) => {
    if (!text?.trim()) return
    get().addBlock(createBlock('paragraph', { text }))
  },

  rewriteBlock: (id, text) => {
    if (!text?.trim()) return
    const target = get().blocks.find((block) => block.id === id)
    if (!target) return

    if (target.type === 'list') {
      const items = text
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean)
      get().updateBlock(id, {
        items: items.length ? items : [''],
      } as Partial<BlockDataMap['list']>)
      return
    }

    const map: Record<BlockType, () => void> = {
      paragraph: () =>
        get().updateBlock(id, { text } as Partial<BlockDataMap['paragraph']>),
      heading: () =>
        get().updateBlock(id, { text } as Partial<BlockDataMap['heading']>),
      quote: () =>
        get().updateBlock(id, { text } as Partial<BlockDataMap['quote']>),
      image: () => undefined,
      list: () => undefined,
    }

    map[target.type]?.()
  },

  expandBlock: (id) => {
    const target = get().blocks.find((block) => block.id === id)
    if (!target) return

    if (target.type === 'list') {
      get().updateBlock(id, {
        items: [...target.data.items, ''],
      } as Partial<BlockDataMap['list']>)
      return
    }

    if (target.type === 'paragraph' || target.type === 'quote') {
      get().updateBlock(id, {
        text: `${target.data.text} `,
      } as Partial<BlockDataMap[typeof target.type]>)
      return
    }

    if (target.type === 'heading') {
      get().updateBlock(id, {
        text: `${target.data.text} `,
      } as Partial<BlockDataMap['heading']>)
    }
  },
}))

