'use client'

import {
  useState,
  useCallback,
  useEffect,
  useRef,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { useRouter } from 'next/navigation'
import { useEditorStore } from '@/stores/editor-store'
import { createStory, updateStory,
  autosaveStoryDetails, uploadStoryImage } from '@/app/actions/stories'
import {
  addChapter,
  updateChapter,
  reorderChapters,
  deleteChapter,
  getChapterRevisions,
  restoreChapterRevision,
  setChapterPublished,
  scheduleChapter,
} from '@/app/actions/chapters'
import { StorySettingsModal, type StoryMeta, type SeriesOption } from '@/components/story-settings-modal'
import { ChapterProgress } from '@/components/editor/chapter-progress'
import { AuthorNoteEditor } from '@/components/editor/author-note-editor'
import { StoryBiblePanel } from '@/components/editor/story-bible-panel'
import { FindReplaceModal } from '@/components/editor/find-replace-modal'
import { ChapterPublishBar } from '@/components/editor/chapter-publish-bar'
import { chapterState } from '@/lib/stories'
import type { BibleKind } from '@/components/editor/editor-context-menu'
import { createStoryNote } from '@/app/actions/story-bible'
import { blocksToHTML } from '@/lib/editor/blocks-to-html'
import { htmlToBlocks } from '@/lib/editor/html-to-blocks'
import type { Block } from '@/lib/editor/types'
import type { Story, Chapter, StoryNote } from '@prisma/client'
import StoryEditor from '@/components/editor/editor-container'
import EditorToolbar from '@/components/editor/toolbar/editor-toolbar'
import {
  Eye,
  EyeOff,
  Save,
  ChevronLeft,
  Loader2,
  X,
  Hash,
  GripVertical,
  Trash2,
  Edit2,
  Clock,
  Plus,
  Download,
  PanelLeftClose,
  PanelLeft,
  Check,
  RotateCcw,
  Settings2,
  Send,
  Undo2,
  BookUser,
  Search,
  Maximize2,
  Minimize2,
} from 'lucide-react'

interface WriteStoryFormProps {
  story?: Story & { chapters: Chapter[]; notes?: StoryNote[] }
  seriesOptions?: SeriesOption[]
}

export default function WriteStoryForm({ story, seriesOptions }: WriteStoryFormProps) {
  const router = useRouter()

  const [title, setTitle] = useState(story?.title || '')
  const [tags, setTags] = useState<string[]>(story?.tags || [])
  const [tagInput, setTagInput] = useState('')
  const [visibility, setVisibility] = useState<'PRIVATE' | 'PUBLIC'>(story?.visibility || 'PRIVATE')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Publishing metadata (saved with the story on Update)
  const [meta, setMeta] = useState<StoryMeta>({
    synopsis: story?.synopsis ?? '',
    coverImageUrl: story?.coverImageUrl ?? '',
    genre: story?.genre ?? '',
    language: story?.language ?? 'en',
    contentRating: story?.contentRating ?? 'GENERAL',
    status: story?.status ?? 'ONGOING',
    showAuthor: story?.showAuthor ?? true,
    seriesId: story?.seriesId ?? '',
    seriesOrder: story?.seriesOrder ?? null,
  })
  const [seriesList, setSeriesList] = useState<SeriesOption[]>(seriesOptions ?? [])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [publishingChapterId, setPublishingChapterId] = useState<string | null>(null)

  // Writer tools
  const [focusMode, setFocusMode] = useState(false)
  const [bibleOpen, setBibleOpen] = useState(false)
  const [findOpen, setFindOpen] = useState(false)
  const [findTerm, setFindTerm] = useState('')
  const [notes, setNotes] = useState<StoryNote[]>(story?.notes ?? [])
  const [sessionStartWords, setSessionStartWords] = useState<number | null>(null)

  // Chapter management state
  const [chapters, setChapters] = useState<Chapter[]>(story?.chapters || [])
  const [activeChapterId, setActiveChapterId] = useState<string>(story?.chapters?.[0]?.id || '')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [autosaveStatus, setAutosaveStatus] = useState<'saved' | 'saving' | 'dirty'>('saved')
  const [renamingChapterId, setRenamingChapterId] = useState<string | null>(null)
  const [renameInput, setRenameInput] = useState('')

  // Revision History State
  const [historyModalOpen, setHistoryModalOpen] = useState(false)
  const [revisions, setRevisions] = useState<any[]>([])
  const [loadingRevisions, setLoadingRevisions] = useState(false)
  const [selectedRevision, setSelectedRevision] = useState<any | null>(null)

  // Drag and Drop state
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  // Editor blocks sync
  const editorBlocks = useEditorStore((s) => s.blocks)
  const setBlocks = useEditorStore((s) => s.setBlocks)

  // Parse HTML → blocks for the active chapter (client-only)
  const [initialBlocks, setInitialBlocks] = useState<Block[] | undefined>()
  const [lastSavedContent, setLastSavedContent] = useState<string>('')

  const activeChapter = chapters.find((ch) => ch.id === activeChapterId)

  // Initial load
  useEffect(() => {
    if (activeChapter) {
      const parsed = htmlToBlocks(activeChapter.content) as Block[]
      setInitialBlocks(parsed)
      setBlocks(parsed)
      setLastSavedContent(activeChapter.content)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Switch Chapters (saves current one immediately before loading next)
  const switchChapter = async (targetChapterId: string) => {
    if (targetChapterId === activeChapterId) return
    setError('')
    setRenamingChapterId(null)

    // 1. Save current chapter content immediately if active
    if (activeChapterId) {
      const htmlContent = blocksToHTML(editorBlocks)
      setSaving(true)
      setAutosaveStatus('saving')
      
      // Update local state content
      setChapters((prev) =>
        prev.map((ch) =>
          ch.id === activeChapterId ? { ...ch, content: htmlContent } : ch
        )
      )
      
      // Call server action to save
      const result = await updateChapter(activeChapterId, { content: htmlContent })
      if (result.error) {
        setError(result.error)
      }
      setLastSavedContent(htmlContent)
      setAutosaveStatus('saved')
      setSaving(false)
    }

    // 2. Set the active chapter id
    setActiveChapterId(targetChapterId)
    
    // 3. Load target chapter content
    const targetChapter = chapters.find((ch) => ch.id === targetChapterId)
    if (targetChapter) {
      const parsed = htmlToBlocks(targetChapter.content) as Block[]
      setInitialBlocks(parsed)
      setBlocks(parsed)
      setLastSavedContent(targetChapter.content)
    }
  }

  // Autosave title, tags and story settings (not visibility) with a debounce
  const [detailsStatus, setDetailsStatus] = useState<'saved' | 'saving' | 'dirty'>('saved')
  const detailsJson = JSON.stringify({ title, tags, meta })
  const savedDetailsRef = useRef(detailsJson)
  useEffect(() => {
    if (!story || detailsJson === savedDetailsRef.current) return
    setDetailsStatus('dirty')
    const timer = setTimeout(async () => {
      setDetailsStatus('saving')
      const result = await autosaveStoryDetails(story.id, { title, tags, meta })
      if (result.error) {
        setError(result.error)
        setDetailsStatus('dirty')
      } else {
        savedDetailsRef.current = detailsJson
        setDetailsStatus('saved')
      }
    }, 1500)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailsJson, story])

  // One indicator for everything that autosaves
  const saveStatus: 'saved' | 'saving' | 'dirty' =
    autosaveStatus === 'saving' || detailsStatus === 'saving'
      ? 'saving'
      : autosaveStatus === 'dirty' || detailsStatus === 'dirty'
        ? 'dirty'
        : 'saved'

  // Warn before closing the tab while something hasn't saved yet
  useEffect(() => {
    if (saveStatus === 'saved') return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saveStatus])

  // Autosave active chapter content with a debounce
  useEffect(() => {
    if (!activeChapterId) return

    const htmlContent = blocksToHTML(editorBlocks)
    if (htmlContent === lastSavedContent) return

    setAutosaveStatus('dirty')

    const delayDebounceFn = setTimeout(async () => {
      setAutosaveStatus('saving')
      const result = await updateChapter(activeChapterId, { content: htmlContent })
      if (!result.error) {
        setLastSavedContent(htmlContent)
        // Sync local chapters array
        setChapters((prev) =>
          prev.map((ch) =>
            ch.id === activeChapterId ? { ...ch, content: htmlContent } : ch
          )
        )
        setAutosaveStatus('saved')
      } else {
        setError(result.error)
        setAutosaveStatus('dirty')
      }
    }, 2500) // 2.5s debounce

    return () => clearTimeout(delayDebounceFn)
  }, [editorBlocks, activeChapterId, lastSavedContent])

  // File upload
  const uploadFile = useCallback(async (file: File): Promise<string | null> => {
    const fd = new FormData()
    fd.append('file', file)
    const result = await uploadStoryImage(fd)
    if (result.error) { setError(result.error); return null }
    return result.imageUrl ?? null
  }, [])

  // Tags
  const handleAddTag = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    const value = e.currentTarget.value.trim().toLowerCase()
    if (e.key !== 'Enter' || !value) return
    e.preventDefault()
    setTags((prev) => (prev.includes(value) ? prev : [...prev, value]))
    setTagInput('')
  }, [])

  // Add Chapter
  const handleAddChapter = async () => {
    if (!story) return
    setError('')
    const num = chapters.length + 1
    const defaultTitle = `Chapter ${num}`
    
    setSaving(true)
    const result = await addChapter(story.id, defaultTitle)
    setSaving(false)
    
    if (result.error) {
      setError(result.error)
    } else if (result.chapter) {
      setChapters((prev) => [...prev, result.chapter as Chapter])
      // Switch to the newly created chapter
      await switchChapter(result.chapter.id)
    }
  }

  // Delete Chapter
  const handleDeleteChapter = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation() // Avoid switching active chapter
    if (chapters.length <= 1) {
      setError('A story must have at least one chapter.')
      return
    }
    if (!confirm('Are you sure you want to delete this chapter? All contents will be permanently lost.')) {
      return
    }

    setError('')
    setSaving(true)
    const result = await deleteChapter(id)
    setSaving(false)

    if (result.error) {
      setError(result.error)
    } else {
      const updated = chapters.filter((c) => c.id !== id)
      setChapters(updated)

      // If active chapter was deleted, fallback to the first remaining
      if (activeChapterId === id) {
        const fallbackId = updated[0]?.id || ''
        setActiveChapterId(fallbackId)
        const fallbackChapter = updated[0]
        if (fallbackChapter) {
          const parsed = htmlToBlocks(fallbackChapter.content) as Block[]
          setInitialBlocks(parsed)
          setBlocks(parsed)
          setLastSavedContent(fallbackChapter.content)
        }
      }
    }
  }

  // Rename Inline
  const startRename = (id: string, currentTitle: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setRenamingChapterId(id)
    setRenameInput(currentTitle)
  }

  const saveRename = async () => {
    if (!renamingChapterId) return
    const targetId = renamingChapterId
    const newTitle = renameInput.trim() || 'Untitled Chapter'
    setRenamingChapterId(null)

    // Update local state
    setChapters((prev) =>
      prev.map((ch) => (ch.id === targetId ? { ...ch, title: newTitle } : ch))
    )

    const result = await updateChapter(targetId, { title: newTitle })
    if (result.error) {
      setError(result.error)
    }
  }

  // Drag and Drop
  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = async (dropIndex: number) => {
    if (draggedIndex === null || draggedIndex === dropIndex || !story) return

    const updated = [...chapters]
    const [draggedItem] = updated.splice(draggedIndex, 1)
    updated.splice(dropIndex, 0, draggedItem)

    const reordered = updated.map((ch, idx) => ({ ...ch, order: idx + 1 }))
    setChapters(reordered)
    setDraggedIndex(null)

    const result = await reorderChapters(story.id, reordered.map((ch) => ch.id))
    if (result.error) {
      setError(result.error)
    }
  }

  // Publish now, schedule, or send back to draft
  type PublishAction = { kind: 'now' } | { kind: 'draft' } | { kind: 'schedule'; at: string }
  const changePublishState = async (ch: Chapter, action: PublishAction) => {
    const state = chapterState(ch)
    if (action.kind === 'draft') {
      const question =
        state === 'scheduled'
          ? `Cancel the schedule for "${ch.title}"? It goes back to being a draft.`
          : `Unpublish "${ch.title}"? Readers will no longer see it.`
      if (!confirm(question)) return
    }

    setError('')
    setPublishingChapterId(ch.id)
    // Save the latest text first so what goes live is current
    if (action.kind !== 'draft' && ch.id === activeChapterId) {
      const htmlContent = blocksToHTML(editorBlocks)
      if (htmlContent !== lastSavedContent) {
        const saved = await updateChapter(ch.id, { content: htmlContent })
        if (saved.error) {
          setError(saved.error)
          setPublishingChapterId(null)
          return
        }
        setLastSavedContent(htmlContent)
      }
    }
    const result =
      action.kind === 'schedule'
        ? await scheduleChapter(ch.id, action.at)
        : await setChapterPublished(ch.id, action.kind === 'now')
    setPublishingChapterId(null)
    if (result.error) {
      setError(result.error)
    } else if (result.chapter) {
      const publishedAt = result.chapter.publishedAt
      setChapters((prev) => prev.map((c) => (c.id === ch.id ? { ...c, publishedAt } : c)))
      if (action.kind !== 'draft' && visibility === 'PRIVATE') {
        setError(
          `Chapter ${action.kind === 'schedule' ? 'scheduled' : 'published'}, but this story is Private. Switch it to Public and click Update so readers can see it.`,
        )
      }
    }
  }

  // Sidebar quick button: draft → publish now; scheduled or published → back to draft
  const handleTogglePublished = (ch: Chapter, e?: React.MouseEvent) => {
    e?.stopPropagation()
    void changePublishState(ch, chapterState(ch) === 'draft' ? { kind: 'now' } : { kind: 'draft' })
  }

  const publishedChapterCount = chapters.filter((c) => chapterState(c) === 'published').length
  const scheduledChapterCount = chapters.filter((c) => chapterState(c) === 'scheduled').length

  // Revisions Modal
  const openHistory = async () => {
    setHistoryModalOpen(true)
    setLoadingRevisions(true)
    const result = await getChapterRevisions(activeChapterId)
    if (result.error) {
      setError(result.error)
    } else if (result.revisions) {
      setRevisions(result.revisions)
      setSelectedRevision(result.revisions[0] || null)
    }
    setLoadingRevisions(false)
  }

  const handleRestore = async (revisionId: string) => {
    if (!confirm('Are you sure you want to restore this revision? Your current unsaved draft will be preserved as a new revision snapshot.')) {
      return
    }

    setSaving(true)
    const activeHtml = blocksToHTML(editorBlocks)
    // Save current content first
    await updateChapter(activeChapterId, { content: activeHtml })

    const result = await restoreChapterRevision(activeChapterId, revisionId)
    setSaving(false)

    if (result.error) {
      setError(result.error)
    } else if (result.content) {
      // Update local state content
      setChapters((prev) =>
        prev.map((ch) =>
          ch.id === activeChapterId ? { ...ch, content: result.content } : ch
        )
      )
      // Reload blocks in editor
      const parsed = htmlToBlocks(result.content) as Block[]
      setInitialBlocks(parsed)
      setBlocks(parsed)
      setLastSavedContent(result.content)
      setHistoryModalOpen(false)
    }
  }

  // Save / Publish
  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      setError('')
      setSaving(true)
      try {
        const activeHtml = blocksToHTML(editorBlocks)
        
        // Save current chapter content immediately
        if (activeChapterId) {
          await updateChapter(activeChapterId, { content: activeHtml })
        }

        // Concatenate all chapters for backward-compatible Story.content
        const concatenatedHtml = chapters
          .map((ch) =>
            ch.id === activeChapterId
              ? `<h2>${ch.title}</h2>${activeHtml}`
              : `<h2>${ch.title}</h2>${ch.content}`
          )
          .join('')

        if (!concatenatedHtml.trim()) {
          setError('Please add some content before saving.')
          setSaving(false)
          return
        }

        const fd = new FormData()
        fd.append('title', title)
        fd.append('content', concatenatedHtml)
        fd.append('tags', JSON.stringify(tags))
        fd.append('visibility', visibility)
        fd.append('imageUrls', JSON.stringify(story?.imageUrls || []))
        fd.append('meta', JSON.stringify(meta))

        const result = story ? await updateStory(story.id, fd) : await createStory(fd)

        if (result.error) {
          setError(result.error)
          setSaving(false)
        } else {
          const targetId = story?.id ?? ('storyId' in result ? result.storyId : undefined)
          router.push(targetId ? `/story/${targetId}` : '/me')
        }
      } catch {
        setError('Failed to save story')
        setSaving(false)
      }
    },
    [editorBlocks, router, story, tags, title, visibility, activeChapterId, chapters, meta]
  )

  // Live active chapter word count
  const countWords = (html: string) =>
    html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').trim().split(/\s+/).filter(Boolean).length
  const activeChapterWordCount = editorBlocks.reduce((acc, b) => {
    if ('text' in b.data && typeof (b.data as { text?: string }).text === 'string')
      return acc + countWords((b.data as { text: string }).text)
    if ('items' in b.data)
      return acc + countWords((b.data as { items: string[] }).items.join(' '))
    return acc
  }, 0)

  // Total word count across all chapters
  const totalWordCount = chapters.reduce((acc, ch) => {
    if (ch.id === activeChapterId) {
      return acc + activeChapterWordCount
    }
    return acc + countWords(ch.content)
  }, 0)

  // Words written since the editor was opened (across all chapters)
  useEffect(() => {
    if (sessionStartWords === null && initialBlocks) setSessionStartWords(totalWordCount)
  }, [sessionStartWords, initialBlocks, totalWordCount])
  const sessionWords = sessionStartWords === null ? 0 : totalWordCount - sessionStartWords

  // Keyboard shortcuts: Ctrl+Shift+F focus mode, Ctrl+Shift+H find & replace, Esc leaves focus mode
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        setFocusMode((f) => !f)
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault()
        setFindTerm('')
        setFindOpen(true)
      } else if (e.key === 'Escape' && focusMode && !findOpen && !settingsOpen && !historyModalOpen) {
        setFocusMode(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [focusMode, findOpen, settingsOpen, historyModalOpen])

  // Right-click → "Add to story bible": create the entry and show it
  const addToBible = async (kind: BibleKind, name: string) => {
    if (!story) return
    const existing = notes.find((n) => n.kind === kind && n.name.toLowerCase() === name.toLowerCase())
    if (!existing) {
      const result = await createStoryNote(story.id, kind, name)
      if (result.error || !result.note) {
        setError(result.error ?? 'Could not add to the story bible')
        return
      }
      setNotes((prev) => [...prev, result.note!])
    }
    setBibleOpen(true)
  }

  const patchChapter = (id: string, patch: Partial<Chapter>) =>
    setChapters((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))

  // Find & replace sees the open chapter's live text, not the last autosave
  const getChapterTexts = () =>
    chapters.map((c) => ({
      id: c.id,
      title: c.title,
      content: c.id === activeChapterId ? blocksToHTML(editorBlocks) : c.content,
    }))

  const handleReplaceAll = async (changes: { id: string; content: string }[], label: string) => {
    setError('')
    for (const change of changes) {
      const result = await updateChapter(change.id, { content: change.content, snapshotLabel: label })
      if (result.error) {
        setError(`Replace stopped: ${result.error}`)
        return
      }
      patchChapter(change.id, { content: change.content })
      if (change.id === activeChapterId) {
        const parsed = htmlToBlocks(change.content) as Block[]
        setInitialBlocks(parsed)
        setBlocks(parsed)
        setLastSavedContent(change.content)
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-screen flex-col bg-[#f8f8f7]">

      {/* ── ROW 1: Menu bar ─────────────────────────────────────────────────── */}
      <div className={`sticky top-0 z-30 ${focusMode ? 'hidden' : 'flex'} items-center gap-2 border-b border-gray-200 bg-white px-3 py-2 shadow-[0_1px_3px_rgba(0,0,0,0.06)] sm:gap-3 sm:px-4`}>
        
        {/* Sidebar Toggle Button */}
        <button
          type="button"
          onClick={() => setSidebarOpen((prev) => !prev)}
          title={sidebarOpen ? "Hide chapters" : "Show chapters"}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 transition-colors"
        >
          {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeft size={18} />}
        </button>

        {/* Back */}
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
        >
          <ChevronLeft size={18} />
        </button>

        {/* Doc name */}
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium leading-tight text-gray-800">
            {title || 'Untitled story'}
          </span>
          <span className="text-[10px] text-gray-400">
            StorySphere / {activeChapter?.title || 'Chapter 1'}
            {activeChapter && (
              <span
                className={`ml-1.5 ${
                  { published: 'text-green-600', scheduled: 'text-sky-600', draft: 'text-amber-600' }[chapterState(activeChapter)]
                }`}
              >
                · {{ published: 'Published', scheduled: 'Scheduled', draft: 'Draft' }[chapterState(activeChapter)]}
              </span>
            )}
          </span>
        </div>

        {/* Save State Indicator */}
        <div className="text-xs text-gray-400 font-medium flex items-center gap-1.5 px-2 bg-gray-50 border border-gray-100 rounded-md py-1">
          {saveStatus === 'saving' && (
            <>
              <Loader2 size={12} className="animate-spin text-violet-500" />
              <span>Saving…</span>
            </>
          )}
          {saveStatus === 'saved' && (
            <>
              <Check size={12} className="text-green-500" />
              <span>All changes saved</span>
            </>
          )}
          {saveStatus === 'dirty' && (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span>Unsaved changes</span>
            </>
          )}
        </div>

        {/* Writer tools */}
        <div className="flex items-center rounded-md border border-gray-200 bg-white shadow-sm">
          <button
            type="button"
            onClick={() => setBibleOpen((o) => !o)}
            title="Story bible: characters, places, notes"
            className={`flex h-8 items-center gap-1.5 rounded-l-md px-2.5 text-xs font-semibold transition-colors ${
              bibleOpen ? 'bg-violet-50 text-violet-700' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <BookUser size={13} />
            <span className="hidden lg:inline">Bible</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFindTerm('')
              setFindOpen(true)
            }}
            title="Find & replace (Ctrl+Shift+H)"
            className="flex h-8 items-center border-l border-gray-200 px-2.5 text-gray-600 transition-colors hover:bg-gray-50"
          >
            <Search size={13} />
          </button>
          <button
            type="button"
            onClick={() => setFocusMode(true)}
            title="Focus mode (Ctrl+Shift+F)"
            className="flex h-8 items-center rounded-r-md border-l border-gray-200 px-2.5 text-gray-600 transition-colors hover:bg-gray-50"
          >
            <Maximize2 size={13} />
          </button>
        </div>

        {/* Story settings */}
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="Story settings"
          className="flex h-8 px-2.5 items-center gap-1.5 rounded-md border border-gray-200 bg-white text-xs font-semibold text-gray-600 shadow-sm transition-all hover:bg-gray-50 active:scale-95"
        >
          <Settings2 size={13} />
          <span className="hidden sm:inline">Settings</span>
        </button>

        {/* Revision History Trigger */}
        <button
          type="button"
          onClick={openHistory}
          title="Revision history"
          className="flex h-8 px-2.5 items-center gap-1.5 rounded-md border border-gray-200 bg-white text-xs font-semibold text-gray-600 shadow-sm transition-all hover:bg-gray-50 active:scale-95"
        >
          <Clock size={13} />
          <span className="hidden sm:inline">History</span>
        </button>

        {/* Export Action */}
        {story && (
          <a
            href={`/api/stories/${story.id}/export`}
            download
            title="Export manuscript"
            className="flex h-8 px-2.5 items-center gap-1.5 rounded-md border border-gray-200 bg-white text-xs font-semibold text-gray-600 shadow-sm transition-all hover:bg-gray-50 active:scale-95"
          >
            <Download size={13} />
            <span className="hidden sm:inline">Export</span>
          </a>
        )}

        {/* Word count */}
        <span className="hidden tabular-nums text-xs text-gray-400 sm:block">
          {activeChapterWordCount} {activeChapterWordCount === 1 ? 'word' : 'words'} (this chapter) / {totalWordCount} total
        </span>

        {/* Visibility toggle */}
        <div className="flex items-center rounded-lg border border-gray-200 bg-gray-50 p-0.5">
          <button
            type="button"
            onClick={() => setVisibility('PRIVATE')}
            className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-all sm:px-2.5 ${
              visibility === 'PRIVATE' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <EyeOff size={12} />
            <span className="hidden sm:inline">Private</span>
          </button>
          <button
            type="button"
            onClick={() => setVisibility('PUBLIC')}
            className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-all sm:px-2.5 ${
              visibility === 'PUBLIC' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Eye size={12} />
            <span className="hidden sm:inline">Public</span>
          </button>
        </div>

        {/* Publish */}
        <button
          type="submit"
          disabled={saving}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 active:scale-95 sm:px-4 sm:text-sm"
        >
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
          <span>{saving ? 'Saving…' : story ? 'Update' : 'Publish'}</span>
        </button>
      </div>

      {/* ── ROW 2: Block toolbar ─────────────────────────────────────────────── */}
      <div className={`sticky top-[49px] z-20 border-b ${focusMode ? 'hidden' : ''} border-gray-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]`}>
        <div className="mx-auto max-w-[860px] overflow-x-auto px-3 sm:px-4">
          <EditorToolbar />
        </div>
      </div>

      {/* ── ROW 3: Left Sidebar + Editor Canvas ─────────────────────────────── */}
      <div className="flex flex-1 relative min-h-0">
        
        {/* Collapsible Left Sidebar */}
        {sidebarOpen && !focusMode && (
          <div className="w-64 shrink-0 border-r border-gray-200 bg-white flex flex-col h-[calc(100vh-97px)] sticky top-[97px] z-10">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Chapters</h3>
              <span className="text-[10px] bg-gray-100 text-gray-500 rounded px-1.5 py-0.5 font-semibold">
                {publishedChapterCount}/{chapters.length} published
                {scheduledChapterCount > 0 && <span className="text-sky-600"> · {scheduledChapterCount} scheduled</span>}
              </span>
            </div>
            
            {/* Chapters list */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {chapters.map((ch, index) => {
                const isActive = ch.id === activeChapterId
                const isRenaming = ch.id === renamingChapterId

                return (
                  <div
                    key={ch.id}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={handleDragOver}
                    onDrop={() => handleDrop(index)}
                    onClick={() => switchChapter(ch.id)}
                    className={`group flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-all cursor-pointer ${
                      isActive
                        ? 'bg-violet-50 text-violet-700 font-semibold shadow-sm ring-1 ring-violet-100/50'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {/* Drag Handle */}
                    <div
                      className="cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500 p-0.5"
                      title="Drag to reorder"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <GripVertical size={13} />
                    </div>

                    {/* Chapter Title / Input */}
                    <div className="flex-1 min-w-0">
                      {isRenaming ? (
                        <input
                          type="text"
                          value={renameInput}
                          onChange={(e) => setRenameInput(e.target.value)}
                          onBlur={saveRename}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault() // don't submit the editor form
                              saveRename()
                            }
                            if (e.key === 'Escape') setRenamingChapterId(null)
                          }}
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                          className="w-full bg-white border border-violet-300 rounded px-1.5 py-0.5 text-xs text-gray-800 outline-none focus:ring-1 focus:ring-violet-500"
                        />
                      ) : (
                        <span
                          className="flex items-center gap-1.5 select-none"
                          onDoubleClick={(e) => startRename(ch.id, ch.title, e)}
                        >
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              { published: 'bg-green-500', scheduled: 'bg-sky-500', draft: 'bg-amber-400' }[chapterState(ch)]
                            }`}
                            title={
                              chapterState(ch) === 'scheduled'
                                ? `Scheduled for ${new Date(ch.publishedAt!).toLocaleString()}`
                                : chapterState(ch) === 'published'
                                  ? 'Published'
                                  : 'Draft'
                            }
                          />
                          <span className="truncate">{ch.title}</span>
                        </span>
                      )}
                    </div>

                    {/* Quick actions (visible on hover) */}
                    <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity ml-1">
                      <button
                        type="button"
                        onClick={(e) => handleTogglePublished(ch, e)}
                        disabled={publishingChapterId === ch.id}
                        title={
                          { published: 'Unpublish chapter', scheduled: 'Cancel schedule', draft: 'Publish chapter now' }[
                            chapterState(ch)
                          ]
                        }
                        className={`p-1 rounded transition-colors ${
                          chapterState(ch) !== 'draft'
                            ? 'text-green-600 hover:bg-amber-50 hover:text-amber-600'
                            : 'text-gray-400 hover:bg-green-50 hover:text-green-600'
                        }`}
                      >
                        {publishingChapterId === ch.id ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : chapterState(ch) !== 'draft' ? (
                          <Undo2 size={12} />
                        ) : (
                          <Send size={12} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => startRename(ch.id, ch.title, e)}
                        title="Rename chapter"
                        className="p-1 rounded text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteChapter(ch.id, e)}
                        title="Delete chapter"
                        className="p-1 rounded text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Add Chapter footer button */}
            <div className="p-3 border-t border-gray-100">
              <button
                type="button"
                onClick={handleAddChapter}
                disabled={saving}
                className="flex items-center justify-center gap-1.5 py-2 px-3 w-full font-semibold text-xs text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-lg transition-all active:scale-95 disabled:opacity-50"
              >
                <Plus size={14} />
                <span>Add chapter</span>
              </button>
            </div>
          </div>
        )}

        {/* Editor Canvas */}
        <div className={`flex-1 overflow-y-auto justify-center flex min-h-full ${focusMode ? 'bg-white pb-24 pt-10' : 'sm:px-4 sm:py-8'}`}>
          <div
            className={`w-full bg-white h-fit ${
              focusMode
                ? 'max-w-[720px] px-6 py-8'
                : 'max-w-[860px] px-5 py-8 sm:rounded-sm sm:px-10 sm:py-12 sm:shadow-[0_1px_8px_rgba(0,0,0,0.08),0_4px_24px_rgba(0,0,0,0.04)] lg:px-16 lg:py-14'
            }`}
          >

            {error && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Active chapter publish state */}
            {activeChapter && !focusMode && (
              <ChapterPublishBar
                title={activeChapter.title}
                publishedAt={activeChapter.publishedAt}
                busy={publishingChapterId === activeChapter.id}
                onPublishNow={() => changePublishState(activeChapter, { kind: 'now' })}
                onToDraft={() => changePublishState(activeChapter, { kind: 'draft' })}
                onSchedule={(at) => changePublishState(activeChapter, { kind: 'schedule', at })}
              />
            )}

            {/* Words, reading time, goal */}
            {activeChapter && !focusMode && (
              <div className="mb-6">
                <ChapterProgress
                  chapterId={activeChapter.id}
                  words={activeChapterWordCount}
                  sessionWords={sessionWords}
                  wordGoal={activeChapter.wordGoal}
                  onGoalSaved={(wordGoal) => patchChapter(activeChapter.id, { wordGoal })}
                  onError={setError}
                />
              </div>
            )}

            {/* Title — scales down on mobile */}
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Title"
              className="mb-3 w-full border-none bg-transparent text-3xl font-extrabold leading-tight tracking-tight text-gray-950 placeholder:text-gray-200 outline-none sm:text-4xl lg:text-[2.75rem]"
            />

            {/* Tags row */}
            <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-dashed border-gray-200 pb-6 lg:mb-10 lg:pb-7">
              <Hash size={13} className="shrink-0 text-gray-300" />
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700 ring-1 ring-violet-100"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                    className="text-violet-400 transition-colors hover:text-violet-700"
                  >
                    <X size={9} />
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                placeholder={tags.length === 0 ? 'Add tags… (Enter)' : 'Add tag…'}
                className="min-w-[100px] border-none bg-transparent text-sm text-gray-400 placeholder:text-gray-300 outline-none"
              />
            </div>

            {/* Editor Canvas */}
            <StoryEditor
              initialBlocks={initialBlocks}
              uploadFile={uploadFile}
              menuActions={{
                onFindText: (text) => {
                  setFindTerm(text)
                  setFindOpen(true)
                },
                onAddToBible: story ? (kind, name) => void addToBible(kind, name) : undefined,
              }}
            />

            {activeChapter && !focusMode && (
              <AuthorNoteEditor
                chapterId={activeChapter.id}
                note={activeChapter.authorNote}
                onSaved={(authorNote) => patchChapter(activeChapter.id, { authorNote })}
                onError={setError}
              />
            )}
          </div>
        </div>

        {/* Story bible (right) */}
        {bibleOpen && !focusMode && story && (
          <StoryBiblePanel
            storyId={story.id}
            notes={notes}
            onNotesChange={setNotes}
            onClose={() => setBibleOpen(false)}
            onError={setError}
          />
        )}
      </div>

      {/* ── Focus mode bar ─────────────────────────────────────────────────── */}
      {focusMode && activeChapter && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-gray-100 bg-white/90 px-4 py-2 backdrop-blur-sm">
          <ChapterProgress
            compact
            chapterId={activeChapter.id}
            words={activeChapterWordCount}
            sessionWords={sessionWords}
            wordGoal={activeChapter.wordGoal}
            onGoalSaved={(wordGoal) => patchChapter(activeChapter.id, { wordGoal })}
            onError={setError}
          />
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <span className="hidden sm:inline">
              {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'dirty' ? 'Unsaved changes' : 'Saved'}
            </span>
            <button
              type="button"
              onClick={() => setFocusMode(false)}
              className="flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-2.5 py-1 font-semibold text-gray-600 hover:bg-gray-50"
            >
              <Minimize2 size={12} /> Exit focus <kbd className="font-mono text-[10px] text-gray-400">Esc</kbd>
            </button>
          </div>
        </div>
      )}

      {/* ── Find & Replace ─────────────────────────────────────────────────── */}
      {findOpen && (
        <FindReplaceModal
          initialTerm={findTerm}
          getChapters={getChapterTexts}
          onReplace={handleReplaceAll}
          onJumpToChapter={(id) => {
            setFindOpen(false)
            switchChapter(id)
          }}
          onClose={() => setFindOpen(false)}
        />
      )}

      {/* ── Story Settings Modal ───────────────────────────────────────────── */}
      {settingsOpen && (
        <StorySettingsModal
          meta={meta}
          onChange={setMeta}
          seriesList={seriesList}
          onSeriesCreated={(s) => setSeriesList((prev) => [...prev, s])}
          onClose={() => setSettingsOpen(false)}
          uploadFile={uploadFile}
          isPublic={visibility === 'PUBLIC'}
          publishedChapterCount={publishedChapterCount}
        />
      )}

      {/* ── Revision History Modal ─────────────────────────────────────────── */}
      {historyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-4xl rounded-xl shadow-2xl flex flex-col h-[600px] overflow-hidden border border-gray-100">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Version History</h3>
                <p className="text-xs text-gray-500">View and restore past auto-saved revisions of &ldquo;{activeChapter?.title}&rdquo;</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                className="h-8 w-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-700 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 flex min-h-0">
              
              {/* Revision list */}
              <div className="w-1/3 border-r border-gray-100 overflow-y-auto bg-gray-50/50 p-3 space-y-1.5">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block px-2 mb-2">Saved Versions</span>
                
                {loadingRevisions ? (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400 gap-2">
                    <Loader2 size={20} className="animate-spin text-violet-500" />
                    <span className="text-xs">Loading revisions…</span>
                  </div>
                ) : revisions.length === 0 ? (
                  <div className="text-center py-12 text-gray-400 text-xs">
                    No past revisions for this chapter yet.
                  </div>
                ) : (
                  revisions.map((rev) => {
                    const isSelected = selectedRevision?.id === rev.id
                    return (
                      <div
                        key={rev.id}
                        onClick={() => setSelectedRevision(rev)}
                        className={`p-3 rounded-lg cursor-pointer transition-all border ${
                          isSelected
                            ? 'bg-white border-violet-200 shadow-sm font-medium text-violet-700'
                            : 'border-transparent hover:bg-gray-100 text-gray-700'
                        }`}
                      >
                        <span className="block text-xs text-gray-400 font-mono">
                          {new Date(rev.createdAt).toLocaleString()}
                        </span>
                        <span className="text-xs truncate block mt-0.5">
                          {rev.label || 'Revision snapshot'}
                        </span>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Revision preview */}
              <div className="flex-1 flex flex-col bg-white p-6 overflow-hidden">
                {selectedRevision ? (
                  <div className="flex flex-col h-full">
                    <div className="mb-4 flex items-center justify-between pb-3 border-b border-gray-100">
                      <div>
                        <span className="text-xs bg-violet-50 text-violet-700 px-2 py-0.5 rounded font-semibold">
                          Revision Preview
                        </span>
                        <span className="text-xs text-gray-400 ml-2 font-mono">
                          Saved: {new Date(selectedRevision.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRestore(selectedRevision.id)}
                        disabled={saving}
                        className="flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-violet-700 active:scale-95 disabled:opacity-60"
                      >
                        <RotateCcw size={12} />
                        <span>Restore this version</span>
                      </button>
                    </div>

                    {/* Preview Area */}
                    <div className="flex-1 overflow-y-auto border border-gray-100 bg-[#fbfbfb] rounded-lg p-5">
                      <div
                        className="prose prose-sm max-w-none text-gray-700"
                        dangerouslySetInnerHTML={{ __html: selectedRevision.content }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center flex-grow text-gray-400 text-sm gap-2">
                    <Clock size={24} />
                    <span>Select a revision from the list to preview</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  )
}
