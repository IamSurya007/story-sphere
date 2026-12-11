'use server'

import { prisma } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { z } from 'zod'

// Story bible entries are private working notes: only the story's author
// can read or change them, and they are never rendered for readers.

const kindSchema = z.enum(['CHARACTER', 'PLACE', 'NOTE'])
const nameSchema = z.string().trim().min(1, 'Name is required').max(120, 'Name is too long')
const descriptionSchema = z.string().max(10000, 'Notes must be under 10,000 characters')

async function requireStoryOwner(storyId: string) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthorized')
  const story = await prisma.story.findUnique({ where: { id: storyId }, select: { userId: true } })
  if (!story || story.userId !== session.user.id) throw new Error('Unauthorized')
}

async function requireNoteOwner(noteId: string) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthorized')
  const note = await prisma.storyNote.findUnique({
    where: { id: noteId },
    select: { story: { select: { userId: true } } },
  })
  if (!note || note.story.userId !== session.user.id) throw new Error('Unauthorized')
}

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof z.ZodError ? error.errors[0].message : error instanceof Error ? error.message : fallback

export async function createStoryNote(storyId: string, kind: string, name: string) {
  try {
    await requireStoryOwner(storyId)
    const note = await prisma.storyNote.create({
      data: { storyId, kind: kindSchema.parse(kind), name: nameSchema.parse(name) },
    })
    return { success: true, note }
  } catch (error) {
    return { error: errorMessage(error, 'Failed to add entry') }
  }
}

export async function updateStoryNote(noteId: string, data: { name?: string; description?: string }) {
  try {
    await requireNoteOwner(noteId)
    const note = await prisma.storyNote.update({
      where: { id: noteId },
      data: {
        ...(data.name !== undefined ? { name: nameSchema.parse(data.name) } : {}),
        ...(data.description !== undefined ? { description: descriptionSchema.parse(data.description) } : {}),
      },
    })
    return { success: true, note }
  } catch (error) {
    return { error: errorMessage(error, 'Failed to save entry') }
  }
}

export async function deleteStoryNote(noteId: string) {
  try {
    await requireNoteOwner(noteId)
    await prisma.storyNote.delete({ where: { id: noteId } })
    return { success: true }
  } catch (error) {
    return { error: errorMessage(error, 'Failed to delete entry') }
  }
}
