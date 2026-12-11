// Find & replace over chapter HTML. Works on text nodes only, so tags,
// attributes and image URLs are never touched. A match that spans two
// differently formatted pieces of text (e.g. half bold) is not found.
// Browser-only (uses DOMParser).

export interface FindOptions {
  caseSensitive: boolean
  wholeWord: boolean
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function buildMatcher(term: string, { caseSensitive, wholeWord }: FindOptions): RegExp | null {
  if (!term) return null
  const body = escapeRegExp(term)
  // \b only understands ASCII; these boundaries also work for Telugu, Hindi, etc.
  const source = wholeWord ? `(?<![\\p{L}\\p{N}\\p{M}_])${body}(?![\\p{L}\\p{N}\\p{M}_])` : body
  return new RegExp(source, `gu${caseSensitive ? '' : 'i'}`)
}

const textNodes = (root: Node): Text[] => {
  const walker = root.ownerDocument!.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  while (walker.nextNode()) nodes.push(walker.currentNode as Text)
  return nodes
}

const parse = (html: string) => new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body

export interface ChapterMatches {
  count: number
  snippets: string[]
}

/** Counts matches and returns up to `maxSnippets` short plain-text excerpts around them. */
export function findInHtml(html: string, matcher: RegExp, maxSnippets = 2): ChapterMatches {
  let count = 0
  const snippets: string[] = []
  for (const node of textNodes(parse(html))) {
    const text = node.data
    matcher.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = matcher.exec(text))) {
      count++
      if (snippets.length < maxSnippets) {
        const start = Math.max(0, m.index - 40)
        const end = Math.min(text.length, m.index + m[0].length + 40)
        snippets.push(`${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`)
      }
      if (m[0].length === 0) matcher.lastIndex++
    }
  }
  return { count, snippets }
}

/** Replaces every match in text nodes. Returns the new HTML and how many were replaced. */
export function replaceInHtml(html: string, matcher: RegExp, replacement: string): { html: string; count: number } {
  const body = parse(html)
  let count = 0
  for (const node of textNodes(body)) {
    matcher.lastIndex = 0
    const next = node.data.replace(matcher, () => {
      count++
      return replacement
    })
    if (next !== node.data) node.data = next
  }
  return { html: count ? body.innerHTML : html, count }
}
