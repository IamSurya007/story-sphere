'use client'

import { create } from 'zustand'
import type { Block, BlockDataMap, BlockType } from '@/lib/editor/types'
import { createBlock, getInitialBlocks } from '@/lib/editor/types'

interface EditorState {
  blocks: Block[]
  focusBlockId: string | null
  addBlock: (block: Block) => void
  insertBlockAfter: (id: string, block: Block) => void
  updateBlock: <Type extends BlockType>(
    id: string,
    data: Partial<BlockDataMap[Type]>
  ) => void
  removeBlock: (id: string) => void
  removeBlockAndFocusPrev: (id: string) => void
  moveBlockUp: (id: string) => void
  moveBlockDown: (id: string) => void
  resetEditor: () => void
  setBlocks: (blocks: Block[]) => void
  setFocusBlockId: (id: string | null) => void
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
  focusBlockId: null,

  addBlock: (block) =>
    set((state) => ({
      blocks: [...state.blocks, block],
      focusBlockId: block.id,
    })),

  insertBlockAfter: (id, block) =>
    set((state) => {
      const index = state.blocks.findIndex((b) => b.id === id)
      if (index === -1) {
        return { blocks: [...state.blocks, block] as Block[], focusBlockId: block.id }
      }
      const updated = [...state.blocks]
      updated.splice(index + 1, 0, block)
      return { blocks: updated as Block[], focusBlockId: block.id }
    }),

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
      ) as Block[],
    })),

  removeBlock: (id) =>
    set((state) => ({
      blocks: state.blocks.filter((block) => block.id !== id) as Block[],
    })),

  removeBlockAndFocusPrev: (id) =>
    set((state) => {
      const index = state.blocks.findIndex((b) => b.id === id)
      const filtered = state.blocks.filter((b) => b.id !== id) as Block[]
      const prevBlock = filtered[Math.max(0, index - 1)]
      return {
        blocks: filtered.length ? filtered : getInitialBlocks(),
        focusBlockId: prevBlock?.id ?? null,
      }
    }),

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

  resetEditor: () => set({ blocks: getInitialBlocks(), focusBlockId: null }),

  setBlocks: (blocks) =>
    set({
      blocks: blocks.length ? blocks : getInitialBlocks(),
      focusBlockId: null,
    }),

  setFocusBlockId: (id) => set({ focusBlockId: id }),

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
