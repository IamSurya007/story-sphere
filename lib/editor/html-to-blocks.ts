import { createBlock, type Block, type TextStyleData } from './types'

const TEXT_ONLY_TAGS = new Set(['p', 'h2', 'blockquote', 'li', 'figcaption'])

const getHTMLContent = (node: Element) => node.innerHTML?.trim() ?? ''

const parseTextStyle = (element: Element): TextStyleData => {
  const style = element.getAttribute('style')
  if (!style) return {}
  const data: TextStyleData = {}
  
  // Font Family
  const fontFamilyMatch = style.match(/font-family:\s*([^;]+)/)
  if (fontFamilyMatch) {
    const family = fontFamilyMatch[1].toLowerCase()
    if (family.includes('playfair')) data.fontFamily = 'playfair'
    else if (family.includes('outfit')) data.fontFamily = 'outfit'
    else if (family.includes('sans')) data.fontFamily = 'sans'
    else if (family.includes('serif')) data.fontFamily = 'serif'
    else if (family.includes('mono') || family.includes('courier')) data.fontFamily = 'mono'
  }

  // Font Size
  const fontSizeMatch = style.match(/font-size:\s*([^;]+)/)
  if (fontSizeMatch) {
    const size = fontSizeMatch[1].trim()
    if (['14px', '16px', '20px', '24px', '32px', '40px'].includes(size)) {
      data.fontSize = size as any
    }
  }

  // Font Weight
  const fontWeightMatch = style.match(/font-weight:\s*([^;]+)/)
  if (fontWeightMatch) {
    const weight = fontWeightMatch[1].trim()
    const weightMap: Record<string, TextStyleData['fontWeight']> = {
      '400': 'normal',
      '500': 'medium',
      '600': 'semibold',
      '700': 'bold',
      '800': 'extrabold',
      'normal': 'normal',
      'medium': 'medium',
      'semibold': 'semibold',
      'bold': 'bold',
      'extrabold': 'extrabold',
    }
    if (weightMap[weight]) {
      data.fontWeight = weightMap[weight]
    }
  }

  // Text Align
  const textAlignMatch = style.match(/text-align:\s*([^;]+)/)
  if (textAlignMatch) {
    const align = textAlignMatch[1].trim()
    if (['left', 'center', 'right', 'justify'].includes(align)) {
      data.textAlign = align as any
    }
  }

  return data
}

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
    const fallbackText = doc.body.innerHTML?.trim() ?? ''
    return [createBlock('paragraph', { text: fallbackText })]
  }

  const blocks: Block[] = []

  elements.forEach((element) => {
    const tag = element.tagName.toLowerCase()

    switch (tag) {
      case 'p': {
        blocks.push(
          createBlock('paragraph', {
            text: getHTMLContent(element),
            ...parseTextStyle(element),
          })
        )
        break
      }
      case 'h2':
      case 'h3': {
        blocks.push(
          createBlock('heading', {
            text: getHTMLContent(element),
            level: tag === 'h2' ? 2 : 3,
            ...parseTextStyle(element),
          })
        )
        break
      }
      case 'figure': {
        const img = element.querySelector('img')
        if (img?.getAttribute('src')) {
          const styleWidth = (element as HTMLElement).style?.width
          const widthPercent = styleWidth?.endsWith('%')
            ? parseInt(styleWidth, 10)
            : undefined
          blocks.push(
            createBlock('image', {
              url: img.getAttribute('src') || '',
              caption: element.querySelector('figcaption')?.innerHTML?.trim() ?? '',
              ...(widthPercent ? { widthPercent } : {}),
            })
          )
        }
        break
      }
      case 'blockquote': {
        const cite = element.querySelector('cite')
        const citeText = cite ? getHTMLContent(cite) : ''
        if (cite) {
          cite.remove()
        }
        blocks.push(
          createBlock('quote', {
            text: getHTMLContent(element),
            cite: citeText,
            ...parseTextStyle(element),
          })
        )
        break
      }
      case 'ul': {
        const items = Array.from(element.children)
          .filter((item) => item.tagName.toLowerCase() === 'li')
          .map((item) => getHTMLContent(item))
        blocks.push(
          createBlock('list', {
            items: items.length ? items : [''],
            ...parseTextStyle(element),
          })
        )
        break
      }
      case 'hr': {
        blocks.push(createBlock('divider'))
        break
      }
      default: {
        if (TEXT_ONLY_TAGS.has(tag)) {
          blocks.push(
            createBlock('paragraph', {
              text: getHTMLContent(element),
              ...parseTextStyle(element),
            })
          )
        }
      }
    }
  })

  return blocks.length ? blocks : [createBlock('paragraph')]
}

