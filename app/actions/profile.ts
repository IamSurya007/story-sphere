'use server'

import { prisma } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { HANDLE_PATTERN, isReservedHandle } from '@/lib/stories'

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Display name is required').max(60, 'Display name is too long'),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(HANDLE_PATTERN, 'Handle must be 3–30 characters: lowercase letters, numbers or _')
    .refine((h) => !isReservedHandle(h), 'That handle is reserved'),
  bio: z.string().trim().max(500, 'Bio must be under 500 characters'),
})

export async function updateProfile(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return { error: 'Unauthorized' }
  }

  const parsed = profileSchema.safeParse({
    name: formData.get('name') ?? '',
    handle: formData.get('handle') ?? '',
    bio: formData.get('bio') ?? '',
  })
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message }
  }

  const { name, handle, bio } = parsed.data

  const taken = await prisma.user.findFirst({
    where: { handle, NOT: { id: session.user.id } },
    select: { id: true },
  })
  if (taken) {
    return { error: 'That handle is already taken' }
  }

  const previous = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { handle: true },
  })

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { name, handle, bio: bio || null },
    })
  } catch (error) {
    // Unique constraint race on handle
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return { error: 'That handle is already taken' }
    }
    return { error: 'Failed to update profile' }
  }

  if (previous?.handle) revalidatePath(`/u/${previous.handle}`)
  revalidatePath(`/u/${handle}`)
  revalidatePath('/stories')
  revalidatePath('/settings/profile')

  return { success: true, handle }
}
