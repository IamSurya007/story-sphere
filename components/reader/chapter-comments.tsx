'use client'

import { useState } from 'react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { Loader2, MessageCircle, Pencil, Reply, Trash2 } from 'lucide-react'
import { addComment, deleteComment, editComment } from '@/app/actions/reader'
import type { CommentView } from '@/lib/reader'

const MAX = 2000

interface ChapterCommentsProps {
  chapterId: string
  initialComments: CommentView[]
  signedIn: boolean
}

export function ChapterComments({ chapterId, initialComments, signedIn }: ChapterCommentsProps) {
  const [comments, setComments] = useState(initialComments)
  const [replyTo, setReplyTo] = useState<string | null>(null)

  const topLevel = comments.filter((c) => !c.parentId)
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id)

  const onEdited = (comment: CommentView) =>
    setComments((prev) => prev.map((c) => (c.id === comment.id ? comment : c)))

  const onPosted = (comment: CommentView) => {
    setComments((prev) => [...prev, comment])
    setReplyTo(null)
  }

  const onDelete = async (id: string) => {
    if (!confirm('Delete this comment? Replies to it are deleted too.')) return
    const result = await deleteComment(id)
    if (result.error) {
      alert(result.error)
      return
    }
    setComments((prev) => prev.filter((c) => c.id !== id && c.parentId !== id))
  }

  return (
    <section className="mt-10" aria-labelledby="comments-heading">
      <h2 id="comments-heading" className="mb-4 flex items-center gap-2 font-serif text-xl text-primary-900">
        <MessageCircle size={18} />
        Comments {comments.length > 0 && <span className="text-primary-400">({comments.length})</span>}
      </h2>

      {signedIn ? (
        <CommentForm chapterId={chapterId} onPosted={onPosted} placeholder="Share what you thought of this chapter…" />
      ) : (
        <p className="mb-6 rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-600">
          <Link href="/auth/signin" className="font-medium text-accent-700 hover:underline">
            Sign in
          </Link>{' '}
          to leave a comment.
        </p>
      )}

      {topLevel.length === 0 ? (
        <p className="text-sm text-primary-500">No comments yet. Be the first to say something.</p>
      ) : (
        <ul className="space-y-5">
          {topLevel.map((c) => (
            <li key={c.id}>
              <CommentItem comment={c} onDelete={onDelete} onEdited={onEdited} onReply={signedIn ? () => setReplyTo(c.id) : undefined} />
              {(repliesOf(c.id).length > 0 || replyTo === c.id) && (
                <ul className="ml-4 mt-3 space-y-3 border-l-2 border-primary-100 pl-4 sm:ml-6">
                  {repliesOf(c.id).map((r) => (
                    <li key={r.id}>
                      <CommentItem comment={r} onDelete={onDelete} onEdited={onEdited} onReply={signedIn ? () => setReplyTo(c.id) : undefined} />
                    </li>
                  ))}
                  {replyTo === c.id && (
                    <li>
                      <CommentForm
                        chapterId={chapterId}
                        parentId={c.id}
                        onPosted={onPosted}
                        onCancel={() => setReplyTo(null)}
                        placeholder="Write a reply…"
                        autoFocus
                      />
                    </li>
                  )}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function CommentItem({
  comment,
  onDelete,
  onEdited,
  onReply,
}: {
  comment: CommentView
  onDelete: (id: string) => void
  onEdited: (comment: CommentView) => void
  onReply?: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(comment.body)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    if (!draft.trim() || saving) return
    if (draft.trim() === comment.body) {
      setEditing(false)
      return
    }
    setSaving(true)
    setError('')
    const result = await editComment(comment.id, draft)
    setSaving(false)
    if (result.error || !result.comment) {
      setError(result.error ?? 'Could not save comment')
      return
    }
    onEdited(result.comment)
    setEditing(false)
  }

  return (
    <article className="group">
      <header className="mb-1 flex flex-wrap items-center gap-x-2 text-sm">
        {comment.name ? (
          comment.handle ? (
            <Link href={`/u/${comment.handle}`} className="font-medium text-primary-900 hover:underline">
              {comment.name}
            </Link>
          ) : (
            <span className="font-medium text-primary-900">{comment.name}</span>
          )
        ) : null}
        {comment.isAuthor && (
          <span className="rounded bg-accent-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-accent-700">
            Author
          </span>
        )}
        <time dateTime={new Date(comment.createdAt).toISOString()} className="text-xs text-primary-400">
          {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
        </time>
        {comment.edited && <span className="text-xs text-primary-400">(edited)</span>}
      </header>
      {editing ? (
        <div>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void save()
              if (e.key === 'Escape') setEditing(false)
            }}
            maxLength={MAX}
            rows={3}
            autoFocus
            aria-label="Edit comment"
            className="w-full resize-y rounded-lg border border-primary-200 bg-white px-3 py-2 text-[15px] text-primary-900 outline-none focus:border-accent-400 focus:ring-1 focus:ring-accent-300"
          />
          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={save}
              disabled={!draft.trim() || saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3 py-1 text-sm font-medium text-white hover:bg-accent-700 disabled:opacity-50"
            >
              {saving && <Loader2 size={12} className="animate-spin" />}
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(comment.body)
                setEditing(false)
              }}
              className="px-2 text-sm text-primary-500 hover:text-primary-800"
            >
              Cancel
            </button>
            {error && <span className="text-sm text-red-600">{error}</span>}
          </div>
        </div>
      ) : (
        <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-primary-800">{comment.body}</p>
      )}
      <div className="mt-1 flex gap-3 text-xs text-primary-400">
        {comment.canEdit && !editing && (
          <button
            type="button"
            onClick={() => {
              setDraft(comment.body)
              setEditing(true)
            }}
            className="inline-flex items-center gap-1 hover:text-accent-700"
          >
            <Pencil size={12} /> Edit
          </button>
        )}
        {onReply && (
          <button type="button" onClick={onReply} className="inline-flex items-center gap-1 hover:text-accent-700">
            <Reply size={12} /> Reply
          </button>
        )}
        {comment.canDelete && (
          <button type="button" onClick={() => onDelete(comment.id)} className="inline-flex items-center gap-1 hover:text-red-600">
            <Trash2 size={12} /> Delete
          </button>
        )}
      </div>
    </article>
  )
}

function CommentForm({
  chapterId,
  parentId,
  onPosted,
  onCancel,
  placeholder,
  autoFocus,
}: {
  chapterId: string
  parentId?: string
  onPosted: (comment: CommentView) => void
  onCancel?: () => void
  placeholder: string
  autoFocus?: boolean
}) {
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [posting, setPosting] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!body.trim() || posting) return
    setPosting(true)
    setError('')
    const result = await addComment(chapterId, body, parentId)
    setPosting(false)
    if (result.error || !result.comment) {
      setError(result.error ?? 'Could not post comment')
      return
    }
    setBody('')
    onPosted(result.comment)
  }

  return (
    <form onSubmit={submit} className="mb-6">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void submit(e)
          if (e.key === 'Escape' && onCancel) onCancel()
        }}
        maxLength={MAX}
        rows={parentId ? 2 : 3}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="w-full resize-y rounded-lg border border-primary-200 bg-white px-3 py-2 text-[15px] text-primary-900 outline-none placeholder:text-primary-400 focus:border-accent-400 focus:ring-1 focus:ring-accent-300"
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          type="submit"
          disabled={!body.trim() || posting}
          className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-accent-700 disabled:opacity-50"
        >
          {posting && <Loader2 size={14} className="animate-spin" />}
          {parentId ? 'Reply' : 'Post comment'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="px-2 text-sm text-primary-500 hover:text-primary-800">
            Cancel
          </button>
        )}
        {body.length > MAX - 200 && (
          <span className="ml-auto text-xs text-primary-400">
            {body.length}/{MAX}
          </span>
        )}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </form>
  )
}
