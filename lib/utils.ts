import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function sanitizeHTML(html: string): string {
  if (typeof window === 'undefined') return html
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  
  const cleanNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || ''
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element
      const tag = el.tagName.toLowerCase()
      const allowedTextTags = ['strong', 'b', 'em', 'i', 'u', 'span', 'a']
      if (allowedTextTags.includes(tag)) {
        let attrs = ''
        if (tag === 'a') {
          const href = el.getAttribute('href')
          if (href) attrs = ` href="${href}" target="_blank" rel="noopener noreferrer"`
        } else if (tag === 'span') {
          const style = el.getAttribute('style')
          if (style) {
            const kept: string[] = []
            if (style.includes('font-family')) {
              const m = style.match(/font-family:[^;]+/)
              if (m) kept.push(m[0])
            }
            if (style.includes('font-size')) {
              const m = style.match(/font-size:[^;]+/)
              if (m) kept.push(m[0])
            }
            if (style.includes('color')) {
              const m = style.match(/color:[^;]+/)
              if (m) kept.push(m[0])
            }
            if (kept.length) attrs = ` style="${kept.join('; ')}"`
          }
        }
        const inner = Array.from(el.childNodes).map(cleanNode).join('')
        return `<${tag}${attrs}>${inner}</${tag}>`
      } else {
        return Array.from(el.childNodes).map(cleanNode).join(' ')
      }
    }
    return ''
  }
  
  return Array.from(doc.body.childNodes).map(cleanNode).join('')
}
