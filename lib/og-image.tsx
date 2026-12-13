import { ImageResponse } from 'next/og'
// Runs on the edge runtime (see app/og): next/og's Node build can't load its
// bundled font on Windows in Next 14.0, and edge works everywhere.
const SITE_NAME = 'StorySphere'

export const OG_SIZE = { width: 1200, height: 630 }

// Same artwork as app/icon.svg, inlined so it needs no file access at runtime
const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#312e81"/></linearGradient><clipPath id="f"><rect x="0" y="37" width="64" height="27"/></clipPath></defs><rect width="64" height="64" rx="14" fill="url(#bg)"/><ellipse cx="32" cy="35" rx="26" ry="8.5" transform="rotate(-16 32 35)" fill="none" stroke="#a5b4fc" stroke-width="2.6"/><path d="M30.8 21.5C25.5 17.8 18.5 17.4 13 19.3v24.4c5.5-1.9 12.5-1.5 17.8 2.2z" fill="#fff"/><path d="M33.2 21.5c5.3-3.7 12.3-4.1 17.8-2.2v24.4c-5.5-1.9-12.5-1.5-17.8 2.2z" fill="#fff"/><ellipse cx="32" cy="35" rx="26" ry="8.5" transform="rotate(-16 32 35)" fill="none" stroke="#c7d2fe" stroke-width="2.6" clip-path="url(#f)"/><circle cx="51" cy="14" r="2.4" fill="#fde68a"/></svg>`
const ICON_SRC = `data:image/svg+xml;base64,${btoa(ICON_SVG)}`

// Same palettes as components/story-cover.tsx, so a story keeps its look
const PALETTES = [
  ['#3b2f63', '#6d5bd0'],
  ['#1f3b4d', '#3f7d99'],
  ['#4a2c2a', '#a0522d'],
  ['#233d2b', '#4f7f5b'],
  ['#4b2142', '#a8487f'],
  ['#2d2d2d', '#6b6b6b'],
  ['#3d3320', '#a1824a'],
  ['#1e2a4a', '#4c6bb3'],
]
function palette(title: string) {
  let h = 0
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) | 0
  return PALETTES[Math.abs(h) % PALETTES.length]
}

// Previews change when a story does, so cache for an hour rather than forever
const HEADERS = { 'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400' }

/** Fetch a cover up front, so a broken image falls back instead of failing the render */
export async function coverDataUrl(url: string | null | undefined) {
  if (!url) return null
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) })
    const type = res.headers.get('content-type') ?? ''
    // Satori can't draw WebP, so only JPEG, PNG and GIF are used
    if (!res.ok || !/^image\/(jpeg|png|gif)/.test(type)) return null
    const bytes = new Uint8Array(await res.arrayBuffer())
    if (bytes.length > 4 * 1024 * 1024) return null
    // btoa rather than Buffer: this runs on the edge runtime
    let binary = ''
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + 0x8000)))
    return `data:${type};base64,${btoa(binary)}`
  } catch {
    return null
  }
}

const clip = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`)

function Brand({ light = false }: { light?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ICON_SRC} width={52} height={52} alt="" />
      <span style={{ fontSize: 30, fontWeight: 700, color: light ? '#ffffff' : '#1e293b' }}>{SITE_NAME}</span>
    </div>
  )
}

/** Default card for the site and pages without their own preview */
export function siteImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: 'linear-gradient(135deg, #312e81 0%, #4f46e5 55%, #6366f1 100%)',
          color: '#ffffff',
        }}
      >
        <Brand light />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05, display: 'flex', flexDirection: 'column' }}>
            <span>Write the story.</span>
            <span style={{ color: '#c7d2fe' }}>Release it weekly.</span>
          </div>
          <div style={{ fontSize: 32, color: '#e0e7ff' }}>Serial fiction, one chapter at a time.</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, headers: HEADERS },
  )
}

export interface StoryCardData {
  title: string
  byline: string
  genre: string | null
  chapters: number
  status: string
  blurb: string
  cover: string | null
}

/** Preview card for one story */
export function storyImage(story: StoryCardData) {
  const [from, to] = palette(story.title)
  const facts = [story.genre, `${story.chapters} ${story.chapters === 1 ? 'chapter' : 'chapters'}`, story.status].filter(Boolean)

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#f8fafc' }}>
        {/* Cover, or a generated one */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 430, padding: 56, background: `linear-gradient(160deg, ${from}, ${to})` }}>
          {story.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={story.cover}
              alt=""
              width={300}
              height={450}
              style={{ width: 300, height: 450, objectFit: 'cover', borderRadius: 12, boxShadow: '0 20px 40px rgba(0,0,0,0.35)' }}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                width: 300,
                height: 450,
                padding: 28,
                borderRadius: 12,
                border: '2px solid rgba(255,255,255,0.35)',
                color: '#ffffff',
              }}
            >
              <div style={{ width: 90, height: 2, background: 'rgba(255,255,255,0.5)' }} />
              <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.15 }}>{clip(story.title, 60)}</div>
              <div style={{ width: 90, height: 2, alignSelf: 'flex-end', background: 'rgba(255,255,255,0.5)' }} />
            </div>
          )}
        </div>

        {/* Details */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, padding: '60px 64px' }}>
          <Brand />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 3, color: '#4f46e5', textTransform: 'uppercase' }}>
              {facts.join('  ·  ')}
            </div>
            <div style={{ fontSize: story.title.length > 40 ? 52 : 64, fontWeight: 700, lineHeight: 1.08, color: '#0f172a' }}>
              {clip(story.title, 80)}
            </div>
            <div style={{ fontSize: 28, color: '#475569' }}>{story.byline}</div>
            {story.blurb && <div style={{ fontSize: 26, lineHeight: 1.4, color: '#334155' }}>{clip(story.blurb, 150)}</div>}
          </div>
          <div style={{ display: 'flex', fontSize: 24, color: '#64748b' }}>Read it free on {SITE_NAME}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, headers: HEADERS },
  )
}
