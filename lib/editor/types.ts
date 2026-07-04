import { nanoid } from 'nanoid'

export type BlockType = 'paragraph' | 'heading' | 'image' | 'quote' | 'list'

export interface ParagraphBlockData {
  text: string
}

export interface HeadingBlockData {
  text: string
  level: 2 | 3
}

export interface ImageBlockData {
  url: string
  caption?: string
  /** Width as a percentage of the column (25 | 50 | 75 | 100). Defaults to auto. */
  widthPercent?: number
}

export interface QuoteBlockData {
  text: string
  cite?: string
}

export interface ListBlockData {
  items: string[]
}

export type BlockDataMap = {
  paragraph: ParagraphBlockData
  heading: HeadingBlockData
  image: ImageBlockData
  quote: QuoteBlockData
  list: ListBlockData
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

