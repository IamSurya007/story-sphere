import type { Block, TextStyleData } from './types'

const escapeAttribute = (value: string) =>
  value.replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const getTextStyle = (data: TextStyleData) => {
  const styles: string[] = []
  if (data.fontFamily) {
    const familyMap = {
      sans: "font-family: var(--font-inter), system-ui, sans-serif",
      serif: "font-family: Georgia, Cambria, serif",
      mono: "font-family: monospace",
      playfair: "font-family: var(--font-playfair), Georgia, serif",
      outfit: "font-family: var(--font-outfit), sans-serif",
    }
    styles.push(familyMap[data.fontFamily] || "font-family: var(--font-inter), system-ui, sans-serif")
  }
  if (data.fontSize) {
    styles.push(`font-size: ${data.fontSize}`)
  }
  if (data.fontWeight) {
    const weightMap = {
      normal: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
      extrabold: '800',
    }
    styles.push(`font-weight: ${weightMap[data.fontWeight] || '400'}`)
  }
  if (data.textAlign) {
    styles.push(`text-align: ${data.textAlign}`)
  }
  return styles.length ? ` style="${styles.join('; ')}"` : ''
}

export const blocksToHTML = (blocks: Block[]): string => {
  if (!blocks.length) {
    return ''
  }

  const html = blocks
    .map((block) => {
      switch (block.type) {
        case 'paragraph': {
          const text = block.data.text || ''
          return text ? `<p${getTextStyle(block.data)}>${text}</p>` : ''
        }
        case 'heading': {
          const text = block.data.text || ''
          if (!text) return ''
          const tag = block.data.level === 3 ? 'h3' : 'h2'
          return `<${tag}${getTextStyle(block.data)}>${text}</${tag}>`
        }
        case 'image': {
          if (!block.data.url) return ''
          const src = escapeAttribute(block.data.url)
          const caption = block.data.caption
            ? `<figcaption>${block.data.caption}</figcaption>`
            : ''
          const widthStyle = block.data.widthPercent
            ? ` style="width:${block.data.widthPercent}%"`
            : ''
          return `<figure${widthStyle}><img src="${src}" alt="" loading="lazy" />${caption}</figure>`
        }
        case 'quote': {
          const text = block.data.text || ''
          const cite = block.data.cite
            ? `<cite>${block.data.cite}</cite>`
            : ''
          return text ? `<blockquote${getTextStyle(block.data)}>${text}${cite}</blockquote>` : ''
        }
        case 'list': {
          const items = (block.data.items || [])
            .map((item) => item.trim())
            .filter(Boolean)
            .map((item) => `<li>${item}</li>`)
            .join('')
          return items ? `<ul${getTextStyle(block.data)}>${items}</ul>` : ''
        }
        case 'divider':
          return '<hr>'
        default:
          return ''
      }
    })
    .filter(Boolean)
    .join('')

  return html
}

