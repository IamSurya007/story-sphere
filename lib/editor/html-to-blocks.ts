import { createBlock, type Block } from './types'

const TEXT_ONLY_TAGS = new Set(['p', 'h2', 'blockquote', 'li', 'figcaption'])

const getTextContent = (node: Element) => node.textContent?.trim() ?? ''

export const htmlToBlocks = (html: string): Block[] => {
  if (!html?.trim()) {
    return [createBlock('paragraph')]
  }

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return [createBlock('paragraph', { text: html })]
  }

  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  const elements = Array.from(doc.body.children)

  if (!elements.length) {
    const fallbackText = doc.body.textContent?.trim() ?? ''
    return [createBlock('paragraph', { text: fallbackText })]
  }

  const blocks: Block[] = []

  elements.forEach((element) => {
    const tag = element.tagName.toLowerCase()

    switch (tag) {
      case 'p': {
        blocks.push(createBlock('paragraph', { text: getTextContent(element) }))
        break
      }
      case 'h2':
      case 'h3': {
        blocks.push(
          createBlock('heading', {
            text: getTextContent(element),
            level: tag === 'h2' ? 2 : 3,
          })
        )
        break
      }
      case 'figure': {
        const img = element.querySelector('img')
        if (img?.getAttribute('src')) {
          // Parse widthPercent from inline style if present (e.g. style="width:50%")
          const styleWidth = (element as HTMLElement).style?.width
          const widthPercent = styleWidth?.endsWith('%')
            ? parseInt(styleWidth, 10)
            : undefined
          blocks.push(
            createBlock('image', {
              url: img.getAttribute('src') || '',
              caption: element.querySelector('figcaption')?.textContent?.trim() ?? '',
              ...(widthPercent ? { widthPercent } : {}),
            })
          )
        }
        break
      }
      case 'blockquote': {
        const cite = element.querySelector('cite')
        const citeText = cite ? cite.textContent?.trim() ?? '' : ''
        if (cite) {
          cite.remove()
        }
        blocks.push(
          createBlock('quote', {
            text: getTextContent(element),
            cite: citeText,
          })
        )
        break
      }
      case 'ul': {
        const items = Array.from(element.children)
          .filter((item) => item.tagName.toLowerCase() === 'li')
          .map((item) => getTextContent(item))
        blocks.push(createBlock('list', { items: items.length ? items : [''] }))
        break
      }
      default: {
        if (TEXT_ONLY_TAGS.has(tag)) {
          blocks.push(createBlock('paragraph', { text: getTextContent(element) }))
        }
      }
    }
  })

  return blocks.length ? blocks : [createBlock('paragraph')]
}

