'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Bold,
  BookUser,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Heading2,
  Heading3,
  Italic,
  List,
  MapPin,
  Pilcrow,
  Plus,
  Quote,
  Scissors,
  Search,
  Sparkle,
  Strikethrough,
  StickyNote,
  Trash2,
  Underline,
} from 'lucide-react'
import { createBlock, type Block, type BlockType } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'

export type BibleKind = 'CHARACTER' | 'PLACE' | 'NOTE'

export interface EditorMenuActions {
  /** Open find & replace with this text filled in */
  onFindText?: (text: string) => void
  /** Add the selected text to the story bible */
  onAddToBible?: (kind: BibleKind, name: string) => void
}

interface MenuState {
  x: number
  y: number
  blockId: string
  selectedText: string
  range: Range | null
  editable: HTMLElement | null
}

const TEXT_TYPES: BlockType[] = ['paragraph', 'heading', 'quote', 'list']
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const mod = isMac ? '⌘' : 'Ctrl+'

/**
 * Right-click menu for the editor. Wraps the blocks; Shift + right-click
 * (or right-click outside a block) still opens the browser's own menu,
 * which is where spelling suggestions live.
 */
export function EditorContextMenu({ children, actions }: { children: ReactNode; actions: EditorMenuActions }) {
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [notice, setNotice] = useState('')
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const block = useEditorStore((s) => (menu ? s.blocks.find((b) => b.id === menu.blockId) : undefined))
  const blockIndex = useEditorStore((s) => (menu ? s.blocks.findIndex((b) => b.id === menu.blockId) : -1))
  const blockCount = useEditorStore((s) => s.blocks.length)

  const close = useCallback(() => {
    setMenu(null)
    setNotice('')
    setPos(null)
  }, [])

  const onContextMenu = (e: React.MouseEvent) => {
    if (e.shiftKey) return // native menu (spellcheck)
    const target = e.target as HTMLElement
    const blockEl = target.closest<HTMLElement>('[data-block-id]')
    if (!blockEl) return
    e.preventDefault()

    const sel = window.getSelection()
    const editable = target.closest<HTMLElement>('[contenteditable="true"]')
    let range: Range | null = null
    let selectedText = ''
    if (sel && sel.rangeCount > 0 && editable && editable.contains(sel.anchorNode)) {
      range = sel.getRangeAt(0).cloneRange()
      selectedText = sel.toString().trim()
    }
    setNotice('')
    setPos(null)
    setMenu({
      x: e.clientX,
      y: e.clientY,
      blockId: blockEl.dataset.blockId!,
      selectedText,
      range,
      editable,
    })
  }

  // Keep the menu inside the window
  useLayoutEffect(() => {
    if (!menu || !menuRef.current) return
    const { width, height } = menuRef.current.getBoundingClientRect()
    const pad = 8
    setPos({
      left: Math.max(pad, Math.min(menu.x, window.innerWidth - width - pad)),
      top: Math.max(pad, Math.min(menu.y, window.innerHeight - height - pad)),
    })
  }, [menu])

  // Close on outside click, Esc, scroll or resize
  useEffect(() => {
    if (!menu) return
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
      }
    }
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [menu, close])

  /** Put the caret/selection back where it was when the menu opened */
  const restoreSelection = () => {
    if (!menu?.editable) return false
    menu.editable.focus()
    if (menu.range) {
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(menu.range)
    }
    return true
  }

  const notifyEdit = () => menu?.editable?.dispatchEvent(new Event('input', { bubbles: true }))

  const runCommand = (command: 'cut' | 'copy' | 'bold' | 'italic' | 'underline' | 'strikeThrough') => {
    if (!restoreSelection()) return
    document.execCommand(command)
    if (command !== 'copy') notifyEdit()
    close()
  }

  const paste = async () => {
    if (!restoreSelection()) return
    try {
      const text = await navigator.clipboard.readText()
      restoreSelection()
      document.execCommand('insertText', false, text)
      notifyEdit()
      close()
    } catch {
      setNotice(`Your browser blocked pasting from this menu. Use ${mod}V instead.`)
    }
  }

  const store = useEditorStore.getState

  const turnInto = (type: BlockType, level?: 2 | 3) => {
    if (!menu || !block) return
    if (block.type !== type) store().changeBlockType(menu.blockId, type)
    if (type === 'heading' && level) store().updateBlock(menu.blockId, { level })
    store().setFocusBlockId(menu.blockId)
    close()
  }

  const blockAction = (action: 'scene' | 'paragraph' | 'duplicate' | 'up' | 'down' | 'delete') => {
    if (!menu || !block) return
    const s = store()
    switch (action) {
      case 'scene':
        s.setActiveBlockId(menu.blockId)
        s.insertSceneBreak()
        break
      case 'paragraph':
        s.insertBlockAfter(menu.blockId, createBlock('paragraph'))
        break
      case 'duplicate':
        s.insertBlockAfter(menu.blockId, createBlock(block.type, structuredClone(block.data) as never) as Block)
        break
      case 'up':
        s.moveBlockUp(menu.blockId)
        break
      case 'down':
        s.moveBlockDown(menu.blockId)
        break
      case 'delete':
        s.removeBlockAndFocusPrev(menu.blockId)
        break
    }
    close()
  }

  const short = (t: string) => (t.length > 24 ? `${t.slice(0, 22)}…` : t)
  const hasSelection = !!menu?.selectedText
  const isText = !!block && TEXT_TYPES.includes(block.type)
  const headingLevel = block?.type === 'heading' ? (block.data as { level?: number }).level : undefined
  const canAddToBible = hasSelection && menu!.selectedText.length <= 80 && !!actions.onAddToBible

  return (
    <div onContextMenu={onContextMenu}>
      {children}

      {menu && block && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Editor menu"
          onMouseDown={(e) => e.preventDefault() /* keep the text selection */}
          className="fixed z-50 w-60 select-none rounded-lg border border-gray-200 bg-white py-1 text-sm text-gray-700 shadow-xl"
          style={pos ? { left: pos.left, top: pos.top } : { left: menu.x, top: menu.y, visibility: 'hidden' }}
        >
          {/* Clipboard */}
          {menu.editable && (
            <Section>
              {hasSelection && <Item icon={<Scissors size={14} />} label="Cut" hint={`${mod}X`} onClick={() => runCommand('cut')} />}
              {hasSelection && <Item icon={<Copy size={14} />} label="Copy" hint={`${mod}C`} onClick={() => runCommand('copy')} />}
              <Item icon={<ClipboardPaste size={14} />} label="Paste" hint={`${mod}V`} onClick={paste} />
              {notice && <p className="px-3 py-1.5 text-xs text-amber-700">{notice}</p>}
            </Section>
          )}

          {/* Formatting for the selected words */}
          {hasSelection && (
            <Section>
              <div className="flex items-center gap-1 px-2 py-1">
                <IconButton label="Bold" onClick={() => runCommand('bold')}><Bold size={14} /></IconButton>
                <IconButton label="Italic" onClick={() => runCommand('italic')}><Italic size={14} /></IconButton>
                <IconButton label="Underline" onClick={() => runCommand('underline')}><Underline size={14} /></IconButton>
                <IconButton label="Strikethrough" onClick={() => runCommand('strikeThrough')}><Strikethrough size={14} /></IconButton>
              </div>
            </Section>
          )}

          {/* Writer tools for the selected words */}
          {hasSelection && (actions.onFindText || canAddToBible) && (
            <Section>
              {actions.onFindText && (
                <Item
                  icon={<Search size={14} />}
                  label={`Find “${short(menu.selectedText)}” in all chapters`}
                  onClick={() => {
                    actions.onFindText!(menu.selectedText)
                    close()
                  }}
                />
              )}
              {canAddToBible && (
                <>
                  <p className="px-3 pb-0.5 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Add to story bible
                  </p>
                  <div className="flex gap-1 px-2 pb-1">
                    {(
                      [
                        ['CHARACTER', 'Character', <BookUser key="c" size={13} />],
                        ['PLACE', 'Place', <MapPin key="p" size={13} />],
                        ['NOTE', 'Note', <StickyNote key="n" size={13} />],
                      ] as const
                    ).map(([kind, label, icon]) => (
                      <button
                        key={kind}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          actions.onAddToBible!(kind, menu.selectedText)
                          close()
                        }}
                        className="flex flex-1 items-center justify-center gap-1 rounded-md border border-gray-200 px-1.5 py-1 text-xs hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                      >
                        {icon}
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </Section>
          )}

          {/* Block style */}
          {isText && (
            <Section>
              <p className="px-3 pb-0.5 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Turn into</p>
              <div className="grid grid-cols-5 gap-1 px-2 pb-1">
                <IconButton label="Text" active={block.type === 'paragraph'} onClick={() => turnInto('paragraph')}><Pilcrow size={14} /></IconButton>
                <IconButton label="Heading" active={headingLevel === 2} onClick={() => turnInto('heading', 2)}><Heading2 size={14} /></IconButton>
                <IconButton label="Subheading" active={headingLevel === 3} onClick={() => turnInto('heading', 3)}><Heading3 size={14} /></IconButton>
                <IconButton label="Quote" active={block.type === 'quote'} onClick={() => turnInto('quote')}><Quote size={14} /></IconButton>
                <IconButton label="List" active={block.type === 'list'} onClick={() => turnInto('list')}><List size={14} /></IconButton>
              </div>
            </Section>
          )}

          {/* Block actions */}
          <Section>
            <Item icon={<Sparkle size={14} />} label="Scene break below" onClick={() => blockAction('scene')} />
            <Item icon={<Plus size={14} />} label="New paragraph below" onClick={() => blockAction('paragraph')} />
            <Item icon={<CopyPlus size={14} />} label="Duplicate block" onClick={() => blockAction('duplicate')} />
            <Item icon={<ArrowUp size={14} />} label="Move up" disabled={blockIndex <= 0} onClick={() => blockAction('up')} />
            <Item icon={<ArrowDown size={14} />} label="Move down" disabled={blockIndex >= blockCount - 1} onClick={() => blockAction('down')} />
          </Section>
          <Section>
            <Item icon={<Trash2 size={14} />} label="Delete block" danger onClick={() => blockAction('delete')} />
          </Section>

          <p className="px-3 pb-1 pt-1.5 text-[11px] text-gray-400">Shift + right-click for spelling suggestions</p>
        </div>
      )}
    </div>
  )
}

function Section({ children }: { children: ReactNode }) {
  return <div className="border-b border-gray-100 py-1 last:border-b-0">{children}</div>
}

function Item({
  icon,
  label,
  hint,
  onClick,
  disabled,
  danger,
}: {
  icon: ReactNode
  label: string
  hint?: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 px-3 py-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        danger ? 'text-red-600 hover:bg-red-50' : 'hover:bg-gray-50'
      }`}
    >
      <span className={danger ? 'text-red-500' : 'text-gray-400'}>{icon}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {hint && <span className="font-mono text-[11px] text-gray-400">{hint}</span>}
    </button>
  )
}

function IconButton({
  label,
  onClick,
  active,
  children,
}: {
  label: string
  onClick: () => void
  active?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role="menuitem"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`flex h-7 flex-1 items-center justify-center rounded-md transition-colors ${
        active ? 'bg-violet-100 text-violet-700' : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      {children}
    </button>
  )
}
