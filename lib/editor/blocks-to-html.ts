import type { Block } from './types'

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const escapeAttribute = (value: string) =>
  value.replace(/"/g, '&quot;').replace(/'/g, '&#39;')

export const blocksToHTML = (blocks: Block[]): string => {
  if (!blocks.length) {
    return ''
  }

  const html = blocks
    .map((block) => {
      switch (block.type) {
        case 'paragraph': {
          const text = escapeHtml(block.data.text || '')
          return text ? `<p>${text}</p>` : ''
        }
        case 'heading': {
          const text = escapeHtml(block.data.text || '')
          if (!text) return ''
          const tag = block.data.level === 3 ? 'h3' : 'h2'
          return `<${tag}>${text}</${tag}>`
        }
        case 'image': {
          if (!block.data.url) return ''
          const src = escapeAttribute(block.data.url)
          const caption = block.data.caption
            ? `<figcaption>${escapeHtml(block.data.caption)}</figcaption>`
            : ''
          const widthStyle = block.data.widthPercent
            ? ` style="width:${block.data.widthPercent}%"`
            : ''
          return `<figure${widthStyle}><img src="${src}" alt="" loading="lazy" />${caption}</figure>`
        }
        case 'quote': {
          const text = escapeHtml(block.data.text || '')
          const cite = block.data.cite
            ? `<cite>${escapeHtml(block.data.cite)}</cite>`
            : ''
          return text ? `<blockquote>${text}${cite}</blockquote>` : ''
        }
        case 'list': {
          const items = (block.data.items || [])
            .map((item) => item.trim())
            .filter(Boolean)
            .map((item) => `<li>${escapeHtml(item)}</li>`)
            .join('')
          return items ? `<ul>${items}</ul>` : ''
        }
        default:
          return ''
      }
    })
    .filter(Boolean)
    .join('')

  return html
}

