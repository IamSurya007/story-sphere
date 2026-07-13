'use client'

import { memo, useCallback } from 'react'
import { useEditorStore } from '@/stores/editor-store'
import { createBlock, type BlockType } from '@/lib/editor/types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Bold,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  ImageIcon,
  Plus,
} from 'lucide-react'

const EditorToolbar = memo(() => {
  const activeBlockId = useEditorStore((state) => state.activeBlockId)
  const blocks = useEditorStore((state) => state.blocks)
  const updateBlock = useEditorStore((state) => state.updateBlock)
  const changeBlockType = useEditorStore((state) => state.changeBlockType)
  const addOrUpdateBlock = useEditorStore((state) => state.addOrUpdateBlock)

  const activeBlock = activeBlockId ? blocks.find((b) => b.id === activeBlockId) : null
  const isTextBased = activeBlock && activeBlock.type !== 'image'

  const currentType = activeBlock && ['paragraph', 'heading', 'quote', 'list'].includes(activeBlock.type)
    ? activeBlock.type
    : ''
  const currentFontFamily = (activeBlock && 'fontFamily' in activeBlock.data) ? activeBlock.data.fontFamily ?? 'sans' : 'sans'
  const currentFontSize = (activeBlock && 'fontSize' in activeBlock.data) ? activeBlock.data.fontSize ?? '16px' : '16px'
  const currentFontWeight = (activeBlock && 'fontWeight' in activeBlock.data) ? activeBlock.data.fontWeight ?? 'normal' : 'normal'
  const currentTextAlign = (activeBlock && 'textAlign' in activeBlock.data) ? activeBlock.data.textAlign ?? 'left' : 'left'

  const handleTypeChange = useCallback(
    (type: string) => {
      if (!activeBlockId || !type) return
      if (!['paragraph', 'heading', 'quote', 'list'].includes(type)) return
      changeBlockType(activeBlockId, type as BlockType)
    },
    [activeBlockId, changeBlockType]
  )

  const handleFontFamilyChange = useCallback(
    (family: string) => {
      if (!activeBlockId || !isTextBased) return
      updateBlock(activeBlockId, { fontFamily: family } as any)
    },
    [activeBlockId, isTextBased, updateBlock]
  )

  const handleFontSizeChange = useCallback(
    (size: string) => {
      if (!activeBlockId || !isTextBased) return
      updateBlock(activeBlockId, { fontSize: size } as any)
    },
    [activeBlockId, isTextBased, updateBlock]
  )

  const handleBoldToggle = useCallback(() => {
    if (!activeBlockId || !isTextBased) return
    const nextWeight = currentFontWeight === 'bold' ? 'normal' : 'bold'
    updateBlock(activeBlockId, { fontWeight: nextWeight } as any)
  }, [activeBlockId, isTextBased, currentFontWeight, updateBlock])

  const handleAlignChange = useCallback(
    (align: string) => {
      if (!activeBlockId || !isTextBased) return
      updateBlock(activeBlockId, { textAlign: align } as any)
    },
    [activeBlockId, isTextBased, updateBlock]
  )

  const handleAddImage = useCallback(() => {
    console.log('handleAddImage click triggered')
    addOrUpdateBlock('image')
  }, [addOrUpdateBlock])

  const handleAddParagraph = useCallback(() => {
    addOrUpdateBlock('paragraph')
  }, [addOrUpdateBlock])

  return (
    <div className="flex flex-wrap items-center gap-1.5 py-2">
      {/* Add Block Quick Button */}
      <button
        type="button"
        title="Add new block"
        onClick={handleAddParagraph}
        className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors"
      >
        <Plus size={16} />
      </button>

      <div className="h-4 w-px bg-gray-200" />

      {/* Block Type Select */}
      <Select
        disabled={!activeBlock}
        value={currentType}
        onValueChange={handleTypeChange}
      >
        <SelectTrigger className="h-8 w-[120px] bg-white border-gray-200 text-xs font-semibold text-gray-700">
          <SelectValue placeholder="Block Style" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="paragraph">Normal text</SelectItem>
          <SelectItem value="heading">Heading</SelectItem>
          <SelectItem value="quote">Quote</SelectItem>
          <SelectItem value="list">Bulleted list</SelectItem>
        </SelectContent>
      </Select>

      <div className="h-4 w-px bg-gray-200" />

      {/* Font Family Select */}
      <Select
        disabled={!isTextBased}
        value={currentFontFamily}
        onValueChange={handleFontFamilyChange}
      >
        <SelectTrigger className="h-8 w-[130px] bg-white border-gray-200 text-xs font-semibold text-gray-700 font-medium">
          <SelectValue placeholder="Font Family" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="sans">Inter (Sans)</SelectItem>
          <SelectItem value="serif">Georgia (Serif)</SelectItem>
          <SelectItem value="mono">Monospace</SelectItem>
          <SelectItem value="playfair">Playfair Display</SelectItem>
          <SelectItem value="outfit">Outfit</SelectItem>
        </SelectContent>
      </Select>

      {/* Font Size Select */}
      <Select
        disabled={!isTextBased}
        value={currentFontSize}
        onValueChange={handleFontSizeChange}
      >
        <SelectTrigger className="h-8 w-[80px] bg-white border-gray-200 text-xs font-semibold text-gray-700">
          <SelectValue placeholder="Size" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="14px">14px</SelectItem>
          <SelectItem value="16px">16px</SelectItem>
          <SelectItem value="20px">20px</SelectItem>
          <SelectItem value="24px">24px</SelectItem>
          <SelectItem value="32px">32px</SelectItem>
          <SelectItem value="40px">40px</SelectItem>
        </SelectContent>
      </Select>

      <div className="h-4 w-px bg-gray-200" />

      {/* Bold Toggle */}
      <button
        type="button"
        disabled={!isTextBased}
        onClick={handleBoldToggle}
        className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
          currentFontWeight === 'bold'
            ? 'bg-violet-100 text-violet-700 font-semibold'
            : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
        } disabled:opacity-50`}
      >
        <Bold size={16} />
      </button>

      <div className="h-4 w-px bg-gray-200" />

      {/* Alignment Group */}
      <div className="flex items-center rounded-md border border-gray-200 bg-white p-0.5">
        {(
          [
            { align: 'left', icon: <AlignLeft size={14} /> },
            { align: 'center', icon: <AlignCenter size={14} /> },
            { align: 'right', icon: <AlignRight size={14} /> },
            { align: 'justify', icon: <AlignJustify size={14} /> },
          ] as const
        ).map(({ align, icon }) => (
          <button
            key={align}
            type="button"
            disabled={!isTextBased}
            onClick={() => handleAlignChange(align)}
            className={`flex h-7 w-7 items-center justify-center rounded transition-colors ${
              currentTextAlign === align
                ? 'bg-violet-100 text-violet-700 font-semibold'
                : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
            } disabled:opacity-50`}
          >
            {icon}
          </button>
        ))}
      </div>

      <div className="h-4 w-px bg-gray-200" />

      {/* Image Block Add */}
      <button
        type="button"
        title="Insert image block"
        onClick={handleAddImage}
        className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors"
      >
        <ImageIcon size={16} />
      </button>
    </div>
  )
})

EditorToolbar.displayName = 'EditorToolbar'

export default EditorToolbar
