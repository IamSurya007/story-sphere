'use client'

import { memo, useCallback } from 'react'
import { useEditorStore } from '@/stores/editor-store'
import { createBlock } from '@/lib/editor/types'
import {
  Type,
  Heading2,
  Heading3,
  Quote,
  List,
  Image,
  RotateCcw,
} from 'lucide-react'

const EditorToolbar = memo(() => {
  const addBlock = useEditorStore((state) => state.addBlock)
  const resetEditor = useEditorStore((state) => state.resetEditor)

  const handleAdd = useCallback(
    (type: Parameters<typeof createBlock>[0], data?: Record<string, unknown>) =>
      addBlock(createBlock(type, data as never)),
    [addBlock]
  )

  const toolbarItems = [
    {
      label: 'Text',
      icon: <Type size={14} />,
      action: () => handleAdd('paragraph'),
      title: 'Add paragraph',
    },
    {
      label: 'H2',
      icon: <Heading2 size={14} />,
      action: () => handleAdd('heading', { level: 2 }),
      title: 'Add Heading 2',
    },
    {
      label: 'H3',
      icon: <Heading3 size={14} />,
      action: () => handleAdd('heading', { level: 3 }),
      title: 'Add Heading 3',
    },
    {
      label: 'Quote',
      icon: <Quote size={14} />,
      action: () => handleAdd('quote'),
      title: 'Add quote',
    },
    {
      label: 'List',
      icon: <List size={14} />,
      action: () => handleAdd('list'),
      title: 'Add list',
    },
    {
      label: 'Image',
      icon: <Image size={14} />,
      action: () => handleAdd('image'),
      title: 'Add image',
    },
  ]

  return (
    <div className="flex items-center gap-1 px-4 py-2">
      <span className="mr-2 text-xs font-medium tracking-wide text-gray-400 uppercase select-none">
        Insert
      </span>
      <div className="flex items-center gap-0.5">
        {toolbarItems.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            title={item.title}
            className="
              flex items-center gap-1.5 rounded-md px-2.5 py-1.5
              text-xs font-medium text-gray-500
              transition-all duration-150
              hover:bg-gray-100 hover:text-gray-800
              active:scale-95
            "
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="ml-auto">
        <button
          type="button"
          onClick={() => resetEditor()}
          title="Clear all content"
          className="
            flex items-center gap-1.5 rounded-md px-2.5 py-1.5
            text-xs font-medium text-gray-400
            transition-all duration-150
            hover:bg-red-50 hover:text-red-500
            active:scale-95
          "
        >
          <RotateCcw size={13} />
          <span>Clear</span>
        </button>
      </div>
    </div>
  )
})

EditorToolbar.displayName = 'EditorToolbar'

export default EditorToolbar
