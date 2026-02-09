'use client'

import {memo, useCallback, useEffect, useMemo, useRef} from 'react'
import { shallow } from 'zustand/shallow'
import type { Block } from '@/lib/editor/types'
import { getInitialBlocks } from '@/lib/editor/types'
import { useEditorStore } from '@/stores/editor-store'
import BlockRenderer from './block-renderer'
import EditorToolbar from './toolbar/editor-toolbar'

interface EditorContainerProps {
  initialBlocks?: Block[]
}

function EditorContainerInner({ initialBlocks }: EditorContainerProps) {

    const blocks = useEditorStore((state) => state.blocks)
    const setBlocks = useEditorStore((state) => state.setBlocks)
    const resetEditor = useEditorStore((state) => state.resetEditor)
    const hydratedRef = useRef(false)

    const blockIds = useMemo(
        () => blocks.map((block) => block.id),
        [blocks]
    )


    useEffect(() => {
        if (hydratedRef.current) return
        setBlocks(initialBlocks?.length ? initialBlocks : getInitialBlocks())
        hydratedRef.current = true
        console.log('editor Container:', blockIds)
    }, [initialBlocks, setBlocks])

    useEffect(() => {
        return () => {
            resetEditor()
        }
    }, [resetEditor])

  const renderBlock = useCallback(
    (id: string) => <BlockRenderer key={id} blockId={id} />,
    []
  )

  return (
    <div className="rounded-2xl border border-primary-200 bg-white shadow-sm">
      <EditorToolbar />
      <div className="divide-y divide-primary-100">
        {blockIds.length === 0 ? null : blockIds.map(renderBlock)}
      </div>
    </div>
  )
}

const EditorContainer = memo(EditorContainerInner)
EditorContainer.displayName = 'EditorContainer'

export default EditorContainer

