import type { ContentRating, Prisma, StoryStatus } from '@prisma/client'

// Client-safe helpers and constants. HTML sanitizing lives in
// lib/sanitize-story-html.ts so it stays out of client bundles.

// A chapter is live once its publish time has passed. A future publishedAt
// means "scheduled": it goes live by itself, with no background job, because
// every reader query compares against the current time.
export const publishedChapterWhere = (): Prisma.ChapterWhereInput => ({
  publishedAt: { lte: new Date() },
})

// A story is listed publicly once it is PUBLIC and has a live chapter.
export const publicStoryWhere = (): Prisma.StoryWhereInput => ({
  visibility: 'PUBLIC',
  chapters: { some: publishedChapterWhere() },
})

export type ChapterState = 'draft' | 'scheduled' | 'published'

export function chapterState(chapter: { publishedAt: Date | string | null }, now = new Date()): ChapterState {
  if (!chapter.publishedAt) return 'draft'
  return new Date(chapter.publishedAt) > now ? 'scheduled' : 'published'
}

export const isChapterLive = (chapter: { publishedAt: Date | string | null }, now = new Date()) =>
  chapterState(chapter, now) === 'published'

// ── Story metadata options ──────────────────────────────────────────────────

export const GENRES = [
  'Fantasy',
  'Science Fiction',
  'Romance',
  'Mystery',
  'Thriller',
  'Horror',
  'Adventure',
  'Drama',
  'Historical',
  'Humor',
  'Slice of Life',
  'Mythology',
  'Poetry',
  'Non-fiction',
  'Other',
] as const

export const LANGUAGES: { code: string; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ml', label: 'മലയാളം (Malayalam)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'other', label: 'Other' },
]

export const CONTENT_RATINGS: { value: ContentRating; label: string; hint: string }[] = [
  { value: 'GENERAL', label: 'General', hint: 'Suitable for all readers' },
  { value: 'TEEN', label: 'Teen', hint: 'Some mature themes, 13+' },
  { value: 'MATURE', label: 'Mature', hint: 'Adult themes, 18+' },
]

export const STORY_STATUSES: { value: StoryStatus; label: string }[] = [
  { value: 'ONGOING', label: 'Ongoing' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'HIATUS', label: 'On hiatus' },
]

export const languageLabel = (code: string) =>
  LANGUAGES.find((l) => l.code === code)?.label ?? code

export const ratingLabel = (value: ContentRating) =>
  CONTENT_RATINGS.find((r) => r.value === value)?.label ?? value

export const statusLabel = (value: StoryStatus) =>
  STORY_STATUSES.find((s) => s.value === value)?.label ?? value

// ── Author handles ──────────────────────────────────────────────────────────

export const HANDLE_PATTERN = /^[a-z0-9_]{3,30}$/

const RESERVED_HANDLES = new Set([
  'admin', 'api', 'auth', 'me', 'settings', 'stories', 'story', 'u', 'write',
  'storysphere', 'support', 'help', 'about', 'login', 'signup', 'signin',
])

export const isReservedHandle = (handle: string) => RESERVED_HANDLES.has(handle)

// ── Text helpers ────────────────────────────────────────────────────────────

export const htmlToPlainText = (html: string | null | undefined) =>
  (html ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

export const previewText = (html: string | null | undefined, max = 200) => {
  const text = htmlToPlainText(html)
  return text.length <= max ? text : `${text.slice(0, max)}…`
}

export const wordCount = (html: string | null | undefined) => {
  const text = htmlToPlainText(html)
  return text ? text.split(' ').length : 0
}
