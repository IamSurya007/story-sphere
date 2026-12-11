'use server'

import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

const titleSchema = z.string().trim().min(1, 'Give the series a name').max(120, 'Series names are up to 120 characters')

// Action: Create a series for the signed-in writer
export async function createSeries(title: string) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return { error: 'Unauthorized' }

    const name = titleSchema.parse(title)
    const existing = await prisma.series.findFirst({
      where: { userId: session.user.id, title: { equals: name, mode: 'insensitive' } },
      select: { id: true, title: true },
    })
    if (existing) return { success: true, series: existing }

    const series = await prisma.series.create({
      data: { userId: session.user.id, title: name },
      select: { id: true, title: true },
    })
    return { success: true, series }
  } catch (error) {
    if (error instanceof z.ZodError) return { error: error.errors[0].message }
    return { error: 'Could not create the series' }
  }
}
