import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function sanitizeHTML(html: string): string {
  if (typeof window === 'undefined') return html
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  
  const isWhiteColor = (val: string): boolean => {
    const norm = val.toLowerCase().replace(/\s+/g, '')
    return (
      norm === '#fff' ||
      norm === '#ffffff' ||
      norm.startsWith('rgb(255,255,255)') ||
      norm.startsWith('rgba(255,255,255')
    )
  }

  const extractKeptStyles = (styleStr: string): string[] => {
    const kept: string[] = []
    
    const fontFamMatch = styleStr.match(/(?:^|;|\s)(font-family\s*:\s*[^;]+)/i)
    if (fontFamMatch) kept.push(fontFamMatch[1].trim())
    
    const fontSzMatch = styleStr.match(/(?:^|;|\s)(font-size\s*:\s*[^;]+)/i)
    if (fontSzMatch) kept.push(fontSzMatch[1].trim())
    
    const colorMatch = styleStr.match(/(?:^|;|\s)color\s*:\s*([^;]+)/i)
    if (colorMatch) {
      const colorValue = colorMatch[1].trim()
      if (!isWhiteColor(colorValue)) {
        kept.push(`color: ${colorValue}`)
      }
    }
    
    return kept
  }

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
        }
        
        const style = el.getAttribute('style')
        if (style) {
          const kept = extractKeptStyles(style)
          if (kept.length) {
            attrs += ` style="${kept.join('; ')}"`
          }
        }
        
        const inner = Array.from(el.childNodes).map(cleanNode).join('')
        return `<${tag}${attrs}>${inner}</${tag}>`
      } else {
        const inner = Array.from(el.childNodes).map(cleanNode).join(' ')
        const style = el.getAttribute('style')
        if (style) {
          const kept = extractKeptStyles(style)
          if (kept.length) {
            return `<span style="${kept.join('; ')}">${inner}</span>`
          }
        }
        return inner
      }
    }
    return ''
  }
  
  return Array.from(doc.body.childNodes).map(cleanNode).join('')
}
