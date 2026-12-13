import { htmlToPlainText } from '@/lib/stories'

export const SITE_NAME = 'StorySphere'
export const SITE_TAGLINE = 'Write and share serial stories'
export const SITE_DESCRIPTION =
  'A home for serial writers: draft chapter by chapter, schedule releases, and build a following of readers.'

/** The public address of the site, used for absolute links in previews and the sitemap */
export function siteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000'
  return raw.replace(/\/+$/, '')
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  mdash: '—',
  ndash: '–',
  hellip: '…',
}

/** Plain text for a meta description: tags stripped, entities decoded, cut at a word */
export function describe(htmlOrText: string | null | undefined, max = 160) {
  const text = htmlToPlainText(htmlOrText)
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
      if (code[0] === '#') {
        const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
        return Number.isFinite(n) ? String.fromCodePoint(n) : match
      }
      return ENTITIES[code.toLowerCase()] ?? match
    })
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–—-]+$/, '')}…`
}
