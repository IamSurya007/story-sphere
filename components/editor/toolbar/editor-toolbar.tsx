'use client'

import { memo, useCallback, useEffect, useState } from 'react'
import { useEditorStore } from '@/stores/editor-store'
import { createBlock, type BlockType } from '@/lib/editor/types'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Asterisk,
  Keyboard,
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
  const isTextBased = activeBlock && activeBlock.type !== 'image' && activeBlock.type !== 'divider'

  const currentType = activeBlock && ['paragraph', 'heading', 'quote', 'list'].includes(activeBlock.type)
    ? activeBlock.type
    : ''
  const currentFontFamily = (activeBlock && 'fontFamily' in activeBlock.data) ? activeBlock.data.fontFamily ?? 'sans' : 'sans'
  const currentFontSize = (activeBlock && 'fontSize' in activeBlock.data) ? activeBlock.data.fontSize ?? '16px' : '16px'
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

  // Inline formatting applies to the selected words (browser editing commands).
  // The text blocks save their innerHTML on input, so changes persist.
  const [inlineState, setInlineState] = useState({ bold: false, italic: false, underline: false, strikeThrough: false })
  useEffect(() => {
    const update = () => {
      const node = document.getSelection()?.anchorNode
      const inEditor = !!node?.parentElement?.closest('[contenteditable]')
      setInlineState({
        bold: inEditor && document.queryCommandState('bold'),
        italic: inEditor && document.queryCommandState('italic'),
        underline: inEditor && document.queryCommandState('underline'),
        strikeThrough: inEditor && document.queryCommandState('strikeThrough'),
      })
    }
    document.addEventListener('selectionchange', update)
    return () => document.removeEventListener('selectionchange', update)
  }, [])

  const applyInline = useCallback((command: 'bold' | 'italic' | 'underline' | 'strikeThrough') => {
    const node = document.getSelection()?.anchorNode
    const editable = node?.parentElement?.closest<HTMLElement>('[contenteditable]')
    if (!editable) return
    document.execCommand(command)
    // Let the block save the new HTML like any other edit
    editable.dispatchEvent(new Event('input', { bubbles: true }))
  }, [])

  const insertSceneBreak = useEditorStore((state) => state.insertSceneBreak)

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

      {/* Inline formatting (selected words) */}
      <div className="flex items-center gap-0.5">
        {(
          [
            { command: 'bold', icon: <Bold size={15} />, label: 'Bold (Ctrl+B)' },
            { command: 'italic', icon: <Italic size={15} />, label: 'Italic (Ctrl+I)' },
            { command: 'underline', icon: <Underline size={15} />, label: 'Underline (Ctrl+U)' },
            { command: 'strikeThrough', icon: <Strikethrough size={15} />, label: 'Strikethrough' },
          ] as const
        ).map(({ command, icon, label }) => (
          <button
            key={command}
            type="button"
            title={label}
            aria-label={label}
            disabled={!isTextBased}
            // mousedown keeps the text selection in the editor
            onMouseDown={(e) => {
              e.preventDefault()
              applyInline(command)
            }}
            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
              inlineState[command]
                ? 'bg-violet-100 text-violet-700'
                : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
            } disabled:opacity-50`}
          >
            {icon}
          </button>
        ))}
      </div>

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

      {/* Scene break */}
      <button
        type="button"
        title="Insert scene break (* * *)"
        onClick={insertSceneBreak}
        className="flex h-8 items-center gap-1 rounded-md px-2 text-xs font-semibold text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
      >
        <Asterisk size={14} />
        <span className="hidden lg:inline">Scene break</span>
      </button>

      {/* Image Block Add */}
      <button
        type="button"
        title="Insert image block"
        onClick={handleAddImage}
        className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors"
      >
        <ImageIcon size={16} />
      </button>

      {/* Keyboard shortcuts reference */}
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Keyboard shortcuts"
            className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
          >
            <Keyboard size={16} />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-72 p-0">
          <div className="border-b border-gray-100 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-gray-400">
            Shortcuts
          </div>
          <dl className="space-y-1.5 px-4 py-3 text-sm">
            {[
              ['Ctrl + B / I / U', 'Bold, italic, underline'],
              ['## + space', 'Heading'],
              ['### + space', 'Small heading'],
              ['> + space', 'Quote'],
              ['- + space', 'Bulleted list'],
              ['*** + space', 'Scene break'],
              ['Ctrl + Shift + F', 'Focus mode'],
              ['Ctrl + Shift + H', 'Find & replace'],
              ['Esc', 'Leave focus mode'],
            ].map(([keys, label]) => (
              <div key={keys} className="flex items-center justify-between gap-3">
                <dt className="text-gray-600">{label}</dt>
                <dd>
                  <kbd className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-mono text-[11px] text-gray-700">
                    {keys}
                  </kbd>
                </dd>
              </div>
            ))}
          </dl>
        </PopoverContent>
      </Popover>
    </div>
  )
})

EditorToolbar.displayName = 'EditorToolbar'

export default EditorToolbar
