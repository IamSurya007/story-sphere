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
  ImageIcon,
} from 'lucide-react'

const Sep = () => (
  <div className="mx-0.5 h-5 w-px shrink-0 self-center bg-gray-200" />
)

const EditorToolbar = memo(() => {
  const addBlock = useEditorStore((s) => s.addBlock)

  const add = useCallback(
    (type: Parameters<typeof createBlock>[0], data?: Record<string, unknown>) =>
      addBlock(createBlock(type, data as never)),
    [addBlock]
  )

  return (
    <div className="flex items-center gap-0.5 px-1 py-1">

      {/* Insert label */}
      <span className="mr-1 select-none text-[10px] font-semibold uppercase tracking-widest text-gray-300">
        Insert
      </span>

      <Btn icon={<Type size={14} />} label="Text" title="Paragraph" onClick={() => add('paragraph')} />

      <Sep />

      <Btn icon={<Heading2 size={14} />} label="H2" title="Heading 2" onClick={() => add('heading', { level: 2 })} />
      <Btn icon={<Heading3 size={14} />} label="H3" title="Heading 3" onClick={() => add('heading', { level: 3 })} />

      <Sep />

      <Btn icon={<Quote size={14} />} label="Quote" title="Blockquote" onClick={() => add('quote')} />
      <Btn icon={<List size={14} />} label="List" title="Bulleted list" onClick={() => add('list')} />

      <Sep />

      <Btn icon={<ImageIcon size={14} />} label="Image" title="Insert image" onClick={() => add('image')} />
    </div>
  )
})

EditorToolbar.displayName = 'EditorToolbar'

function Btn({
  icon,
  label,
  title,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  title: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium text-gray-500 transition-all hover:bg-gray-100 hover:text-gray-800 active:scale-[0.96]"
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

export default EditorToolbar
