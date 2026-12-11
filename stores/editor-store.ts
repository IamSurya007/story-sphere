'use client'

import { create } from 'zustand'
import type { Block, BlockDataMap, BlockType } from '@/lib/editor/types'
import { createBlock, getInitialBlocks } from '@/lib/editor/types'

interface EditorState {
  blocks: Block[]
  focusBlockId: string | null
  activeBlockId: string | null
  focusCaretPosition: 'start' | 'end'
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
  setActiveBlockId: (id: string | null) => void
  setFocusCaretPosition: (pos: 'start' | 'end') => void
  addOrUpdateBlock: (type: BlockType, data?: Partial<BlockDataMap[BlockType]>) => void
  changeBlockType: (id: string, newType: BlockType) => void
  insertSceneBreak: () => void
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
  activeBlockId: null,
  focusCaretPosition: 'end',

  addBlock: (block) =>
    set((state) => ({
      blocks: [...state.blocks, block],
      focusBlockId: block.id,
      activeBlockId: block.id,
      focusCaretPosition: 'end',
    })),

  insertBlockAfter: (id, block) =>
    set((state) => {
      const index = state.blocks.findIndex((b) => b.id === id)
      if (index === -1) {
        return {
          blocks: [...state.blocks, block] as Block[],
          focusBlockId: block.id,
          activeBlockId: block.id,
          focusCaretPosition: 'start',
        }
      }
      const updated = [...state.blocks]
      updated.splice(index + 1, 0, block)
      return {
        blocks: updated as Block[],
        focusBlockId: block.id,
        activeBlockId: block.id,
        focusCaretPosition: 'start',
      }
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
    set((state) => {
      const updated = state.blocks.filter((block) => block.id !== id) as Block[]
      const activeId = state.activeBlockId === id ? (updated[0]?.id ?? null) : state.activeBlockId
      return {
        blocks: updated,
        activeBlockId: activeId,
      }
    }),

  removeBlockAndFocusPrev: (id) =>
    set((state) => {
      const index = state.blocks.findIndex((b) => b.id === id)
      const filtered = state.blocks.filter((b) => b.id !== id) as Block[]
      const prevBlock = filtered[Math.max(0, index - 1)]
      return {
        blocks: filtered.length ? filtered : getInitialBlocks(),
        focusBlockId: prevBlock?.id ?? null,
        activeBlockId: prevBlock?.id ?? null,
        focusCaretPosition: 'end',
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

  resetEditor: () =>
    set({
      blocks: getInitialBlocks(),
      focusBlockId: null,
      activeBlockId: null,
      focusCaretPosition: 'end',
    }),

  setBlocks: (blocks) =>
    set({
      blocks: blocks.length ? blocks : getInitialBlocks(),
      focusBlockId: null,
      activeBlockId: null,
      focusCaretPosition: 'end',
    }),

  setFocusBlockId: (id) => set({ focusBlockId: id }),

  setActiveBlockId: (id) => set({ activeBlockId: id }),

  setFocusCaretPosition: (pos) => set({ focusCaretPosition: pos }),

  addOrUpdateBlock: (type, data) =>
    set((state) => {
      const activeId = state.activeBlockId
      const newBlock = createBlock(type, data as any)
      console.log('addOrUpdateBlock in store called:', { type, activeId, newBlock })

      if (!activeId) {
        return {
          blocks: [...state.blocks, newBlock],
          focusBlockId: newBlock.id,
          activeBlockId: newBlock.id,
          focusCaretPosition: 'end',
        }
      }

      const index = state.blocks.findIndex((b) => b.id === activeId)
      if (index === -1) {
        return {
          blocks: [...state.blocks, newBlock],
          focusBlockId: newBlock.id,
          activeBlockId: newBlock.id,
          focusCaretPosition: 'end',
        }
      }

      const activeBlock = state.blocks[index]
      const isEmptyText =
        ('text' in activeBlock.data && !activeBlock.data.text?.trim()) ||
        (activeBlock.type === 'list' &&
          activeBlock.data.items.length === 1 &&
          !activeBlock.data.items[0]?.trim())

      if (isEmptyText && activeBlock.type !== 'image') {
        const updated = [...state.blocks]
        updated[index] = newBlock
        return {
          blocks: updated,
          focusBlockId: newBlock.id,
          activeBlockId: newBlock.id,
          focusCaretPosition: 'end',
        }
      } else {
        const updated = [...state.blocks]
        updated.splice(index + 1, 0, newBlock)
        return {
          blocks: updated,
          focusBlockId: newBlock.id,
          activeBlockId: newBlock.id,
          focusCaretPosition: 'end',
        }
      }
    }),

  // Scene break after the active block, followed by a fresh paragraph to keep writing in
  insertSceneBreak: () =>
    set((state) => {
      const divider = createBlock('divider')
      const paragraph = createBlock('paragraph')
      const index = state.activeBlockId
        ? state.blocks.findIndex((b) => b.id === state.activeBlockId)
        : -1
      const updated = [...state.blocks]
      const at = index === -1 ? updated.length : index + 1
      updated.splice(at, 0, divider, paragraph)
      return {
        blocks: updated as Block[],
        focusBlockId: paragraph.id,
        activeBlockId: paragraph.id,
        focusCaretPosition: 'start',
      }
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
      divider: () => undefined,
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

  changeBlockType: (id, newType) =>
    set((state) => {
      const index = state.blocks.findIndex((b) => b.id === id)
      if (index === -1) return state
      const oldBlock = state.blocks[index]

      let text = ''
      if ('text' in oldBlock.data) {
        text = oldBlock.data.text
      } else if ('items' in oldBlock.data) {
        text = oldBlock.data.items.join('\n')
      }

      // Preserve style properties if they exist
      const styles = {
        fontFamily: (oldBlock.data as any).fontFamily,
        fontSize: (oldBlock.data as any).fontSize,
        fontWeight: (oldBlock.data as any).fontWeight,
        textAlign: (oldBlock.data as any).textAlign,
      }

      let newData: any = { text, ...styles }
      if (newType === 'heading') {
        newData = { text, level: 2, ...styles }
      } else if (newType === 'list') {
        newData = { items: text.split('\n').filter(Boolean), ...styles }
        if (!newData.items.length) newData.items = ['']
      } else if (newType === 'quote') {
        newData = { text, cite: '', ...styles }
      } else if (newType === 'image') {
        newData = { url: '', caption: '', widthPercent: 100 }
      } else if (newType === 'divider') {
        newData = {}
      }

      const newBlock = {
        id,
        type: newType,
        data: newData,
      } as Block

      const updated = [...state.blocks]
      updated[index] = newBlock

      return {
        blocks: updated,
      }
    }),
}))
