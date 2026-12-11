'use server'

import { prisma } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { uploadImageToS3 } from '@/lib/s3'
import { GENRES, LANGUAGES } from '@/lib/stories'

const createStorySchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200, 'Title is too long'),
  content: z.string().min(1, 'Content is required'),
  tags: z.array(z.string()).default([]),
  visibility: z.enum(['PRIVATE', 'PUBLIC']),
  imageUrls: z.array(z.string()).default([]),
})

// Publishing metadata, edited from the story settings panel in the editor
const storyMetaSchema = z.object({
  synopsis: z.string().trim().max(2000, 'Synopsis must be under 2000 characters').nullable(),
  coverImageUrl: z.string().url().nullable(),
  genre: z.enum(GENRES).nullable(),
  language: z.string().refine((v) => LANGUAGES.some((l) => l.code === v), 'Unknown language'),
  contentRating: z.enum(['GENERAL', 'TEEN', 'MATURE']),
  status: z.enum(['ONGOING', 'COMPLETED', 'HIATUS']),
  showAuthor: z.boolean(),
  seriesId: z.string().nullable().optional(),
  seriesOrder: z.number().int().min(1, 'Book numbers start at 1').max(999).nullable().optional(),
})

// A story can only join a series that belongs to the same writer
async function assertSeriesOwner(meta: { seriesId?: string | null } | null, userId: string) {
  if (!meta?.seriesId) return
  const series = await prisma.series.findUnique({ where: { id: meta.seriesId }, select: { userId: true } })
  if (!series || series.userId !== userId) throw new z.ZodError([
    { code: 'custom', path: ['seriesId'], message: 'That series no longer exists' },
  ])
}

const readStoryMeta = (formData: FormData) => {
  const raw = formData.get('meta')
  if (!raw) return null
  const parsed = JSON.parse(raw as string)
  return storyMetaSchema.parse({
    ...parsed,
    synopsis: parsed.synopsis?.trim() ? parsed.synopsis : null,
    coverImageUrl: parsed.coverImageUrl || null,
    genre: parsed.genre || null,
    seriesId: parsed.seriesId === undefined ? undefined : parsed.seriesId || null,
    seriesOrder: parsed.seriesId ? parsed.seriesOrder ?? null : parsed.seriesId === undefined ? undefined : null,
  })
}

export async function createStory(formData: FormData) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return { error: 'Unauthorized' }
    }

    const rawData = {
      title: formData.get('title') as string,
      content: formData.get('content') as string,
      tags: JSON.parse((formData.get('tags') as string) || '[]'),
      visibility: formData.get('visibility') as 'PRIVATE' | 'PUBLIC',
      imageUrls: JSON.parse((formData.get('imageUrls') as string) || '[]'),
    }

    const validatedData = createStorySchema.parse(rawData)

    const story = await prisma.story.create({
      data: {
        userId: session.user.id,
        title: validatedData.title,
        content: validatedData.content,
        tags: validatedData.tags,
        visibility: validatedData.visibility,
        imageUrls: validatedData.imageUrls,
      },
    })

    revalidatePath('/me')
    revalidatePath('/stories')
    revalidatePath('/')

    return { success: true, storyId: story.id }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { error: error.errors[0].message }
    }
    return { error: 'Failed to create story' }
  }
}

export async function updateStory(storyId: string, formData: FormData) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return { error: 'Unauthorized' }
    }

    // Verify ownership
    const existingStory = await prisma.story.findUnique({
      where: { id: storyId },
    })

    if (!existingStory || existingStory.userId !== session.user.id) {
      return { error: 'Unauthorized' }
    }

    const rawData = {
      title: formData.get('title') as string,
      content: formData.get('content') as string,
      tags: JSON.parse((formData.get('tags') as string) || '[]'),
      visibility: formData.get('visibility') as 'PRIVATE' | 'PUBLIC',
      imageUrls: JSON.parse((formData.get('imageUrls') as string) || '[]'),
    }

    const validatedData = createStorySchema.parse(rawData)
    const meta = readStoryMeta(formData)
    await assertSeriesOwner(meta, session.user.id)

    await prisma.story.update({
      where: { id: storyId },
      data: {
        title: validatedData.title,
        content: validatedData.content,
        tags: validatedData.tags,
        visibility: validatedData.visibility,
        imageUrls: validatedData.imageUrls,
        ...(meta ?? {}),
      },
    })

    revalidatePath('/me')
    revalidatePath('/stories')
    revalidatePath(`/story/${storyId}`, 'layout')
    revalidatePath('/u/[handle]', 'page')

    return { success: true }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { error: error.errors[0].message }
    }
    return { error: 'Failed to update story' }
  }
}

export async function deleteStory(storyId: string) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return { error: 'Unauthorized' }
    }

    // Verify ownership
    const existingStory = await prisma.story.findUnique({
      where: { id: storyId },
    })

    if (!existingStory || existingStory.userId !== session.user.id) {
      return { error: 'Unauthorized' }
    }

    await prisma.story.delete({
      where: { id: storyId },
    })

    revalidatePath('/me')
    revalidatePath('/stories')

    return { success: true }
  } catch (error) {
    return { error: 'Failed to delete story' }
  }
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export async function uploadStoryImage(formData: FormData) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return { error: 'Unauthorized' }
    }

    const file = formData.get('file') as File
    if (!file) {
      return { error: 'No file provided' }
    }

    // Only plain raster images: SVG can carry scripts
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return { error: 'Images must be JPEG, PNG, WebP or GIF' }
    }

    // Max 4MB (Vercel rejects request bodies over 4.5MB)
    if (file.size > 4 * 1024 * 1024) {
      return { error: 'Images must be smaller than 4MB' }
    }

    const imageUrl = await uploadImageToS3(file, session.user.id)
    console.log('Image uploaded to URL:', imageUrl)

    return { success: true, imageUrl }
  } catch (error) {
    // Return the actual error message if it's an Error instance
    const errorMessage = error instanceof Error ? error.message : 'Failed to upload image'
    return { error: errorMessage }
  }
}



// Action: Autosave the story's details from the editor. Visibility is left
// out on purpose: going public stays a deliberate click on Update.
const autosaveSchema = z.object({
  title: z.string().trim().max(200, 'Title is too long'),
  tags: z.array(z.string().trim().min(1).max(50)).max(20, 'Up to 20 tags'),
})

export async function autosaveStoryDetails(
  storyId: string,
  details: { title: string; tags: string[]; meta?: unknown },
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return { error: 'Unauthorized' }

    const existing = await prisma.story.findUnique({ where: { id: storyId }, select: { userId: true } })
    if (!existing || existing.userId !== session.user.id) return { error: 'Unauthorized' }

    const { title, tags } = autosaveSchema.parse({ title: details.title, tags: details.tags })
    const fd = new FormData()
    if (details.meta) fd.append('meta', JSON.stringify(details.meta))
    const meta = readStoryMeta(fd)
    await assertSeriesOwner(meta, session.user.id)

    await prisma.story.update({
      where: { id: storyId },
      data: {
        // An empty title while typing keeps the last one instead of failing
        ...(title ? { title } : {}),
        tags,
        ...(meta ?? {}),
      },
    })

    revalidatePath('/me')
    revalidatePath(`/story/${storyId}`, 'layout')
    return { success: true }
  } catch (error) {
    if (error instanceof z.ZodError) return { error: error.errors[0].message }
    return { error: 'Failed to autosave story details' }
  }
}
