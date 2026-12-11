import Image from 'next/image'

// Muted two-tone backgrounds for stories without an uploaded cover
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

function hash(text: string) {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0
  return Math.abs(h)
}

interface StoryCoverProps {
  title: string
  url?: string | null
  /** Tailwind size classes, e.g. "h-36 w-24" (keep a 2:3 shape) */
  className?: string
  /** Rendered width in px, for image sizing */
  sizes: number
  priority?: boolean
}

/** A story's cover, or a generated one with the title when none was uploaded */
export function StoryCover({ title, url, className = 'h-36 w-24', sizes, priority }: StoryCoverProps) {
  if (url) {
    return (
      <div className={`relative shrink-0 overflow-hidden rounded-md bg-primary-100 shadow-sm ${className}`}>
        <Image src={url} alt="" fill sizes={`${sizes}px`} className="object-cover" priority={priority} />
      </div>
    )
  }

  const [from, to] = PALETTES[hash(title) % PALETTES.length]
  const small = sizes < 80
  return (
    <div
      aria-hidden
      className={`relative flex shrink-0 flex-col justify-between overflow-hidden rounded-md p-2 text-white shadow-sm ${className}`}
      style={{ background: `linear-gradient(160deg, ${from}, ${to})` }}
    >
      <span className="h-px w-1/3 bg-white/40" />
      <span
        className={`line-clamp-4 break-words font-serif leading-tight ${small ? 'text-[9px]' : sizes < 120 ? 'text-xs' : 'text-base'}`}
      >
        {title}
      </span>
      <span className="h-px w-1/3 self-end bg-white/40" />
    </div>
  )
}
