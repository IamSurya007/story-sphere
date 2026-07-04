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

const DIVIDER = () => (
  <div className="mx-1 h-4 w-px bg-gray-200 self-center shrink-0" />
)

const EditorToolbar = memo(() => {
  const addBlock = useEditorStore((state) => state.addBlock)

  const handleAdd = useCallback(
    (type: Parameters<typeof createBlock>[0], data?: Record<string, unknown>) =>
      addBlock(createBlock(type, data as never)),
    [addBlock]
  )

  return (
    <div className="flex items-center gap-0.5 py-1.5">
      {/* Text blocks */}
      <ToolbarBtn
        icon={<Type size={13} />}
        label="Text"
        title="Add paragraph (⌘↵)"
        onClick={() => handleAdd('paragraph')}
      />
      <DIVIDER />
      <ToolbarBtn
        icon={<Heading2 size={13} />}
        label="H2"
        title="Heading 2"
        onClick={() => handleAdd('heading', { level: 2 })}
      />
      <ToolbarBtn
        icon={<Heading3 size={13} />}
        label="H3"
        title="Heading 3"
        onClick={() => handleAdd('heading', { level: 3 })}
      />
      <DIVIDER />
      <ToolbarBtn
        icon={<Quote size={13} />}
        label="Quote"
        title="Blockquote"
        onClick={() => handleAdd('quote')}
      />
      <ToolbarBtn
        icon={<List size={13} />}
        label="List"
        title="Bulleted list"
        onClick={() => handleAdd('list')}
      />
      <DIVIDER />
      <ToolbarBtn
        icon={<ImageIcon size={13} />}
        label="Image"
        title="Insert image"
        onClick={() => handleAdd('image')}
      />
    </div>
  )
})

EditorToolbar.displayName = 'EditorToolbar'

// ── Shared button component ───────────────────────────────────────────────────
function ToolbarBtn({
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
      className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-gray-500 transition-all hover:bg-gray-100 hover:text-gray-800 active:scale-95"
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

export default EditorToolbar
