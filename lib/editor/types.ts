import { nanoid } from 'nanoid'

export type BlockType = 'paragraph' | 'heading' | 'image' | 'quote' | 'list' | 'divider'

export interface TextStyleData {
  fontSize?: '14px' | '16px' | '20px' | '24px' | '32px' | '40px'
  fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold' | 'extrabold'
  textAlign?: 'left' | 'center' | 'right' | 'justify'
  fontFamily?: 'sans' | 'serif' | 'mono' | 'playfair' | 'outfit'
}

export interface ParagraphBlockData extends TextStyleData {
  text: string
}

export interface HeadingBlockData extends TextStyleData {
  text: string
  level: 2 | 3
}

export interface ImageBlockData {
  url: string
  caption?: string
  /** Width as a percentage of the column (25 | 50 | 75 | 100). Defaults to auto. */
  widthPercent?: number
}

export interface QuoteBlockData extends TextStyleData {
  text: string
  cite?: string
}

export interface ListBlockData extends TextStyleData {
  items: string[]
}

/** Scene break, rendered as a centered "* * *" */
export type DividerBlockData = Record<string, never>

export type BlockDataMap = {
  paragraph: ParagraphBlockData
  heading: HeadingBlockData
  image: ImageBlockData
  quote: QuoteBlockData
  list: ListBlockData
  divider: DividerBlockData
}

export type Block = {
  [Type in BlockType]: {
    id: string
    type: Type
    data: BlockDataMap[Type]
  }
}[BlockType]

const defaultBlockData: BlockDataMap = {
  paragraph: { text: '' },
  heading: { text: '', level: 2 },
  image: { url: '', caption: '' },
  quote: { text: '', cite: '' },
  list: { items: [''] },
  divider: {},
}

type BlockFor<Type extends BlockType> = Extract<Block, { type: Type }>

export const createBlock = <Type extends BlockType>(
  type: Type,
  data?: Partial<BlockDataMap[Type]>
): BlockFor<Type> =>
  ({
    id: nanoid(),
    type,
    data: {
      ...defaultBlockData[type],
      ...data,
    } as BlockDataMap[Type],
  } as unknown as BlockFor<Type>)

export const getInitialBlocks = (): Block[] => [createBlock('paragraph')]

export const getStyleClasses = (
  data: TextStyleData,
  defaultSize = 'text-lg',
  defaultWeight = 'font-normal'
) => {
  const classes: string[] = []

  // Font Family
  if (data.fontFamily) {
    const familyMap = {
      sans: 'font-sans',
      serif: 'font-serif',
      mono: 'font-mono',
      playfair: 'font-playfair',
      outfit: 'font-outfit',
    }
    classes.push(familyMap[data.fontFamily] || 'font-sans')
  }

  // Font Size
  if (data.fontSize) {
    const sizeMap = {
      '14px': 'text-sm',
      '16px': 'text-base',
      '20px': 'text-xl',
      '24px': 'text-2xl',
      '32px': 'text-3xl',
      '40px': 'text-4xl',
    }
    classes.push(sizeMap[data.fontSize] || defaultSize)
  } else {
    classes.push(defaultSize)
  }

  // Font Weight
  if (data.fontWeight) {
    const weightMap = {
      normal: 'font-normal',
      medium: 'font-medium',
      semibold: 'font-semibold',
      bold: 'font-bold',
      extrabold: 'font-extrabold',
    }
    classes.push(weightMap[data.fontWeight] || defaultWeight)
  } else {
    classes.push(defaultWeight)
  }

  // Text Align
  if (data.textAlign) {
    const alignMap = {
      left: 'text-left',
      center: 'text-center',
      right: 'text-right',
      justify: 'text-justify',
    }
    classes.push(alignMap[data.textAlign] || 'text-left')
  }

  return classes.join(' ')
}


