import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export default async function WritePage() {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    redirect('/auth/signin')
  }

  // Create a blank story with a default empty chapter
  const story = await prisma.story.create({
    data: {
      userId: session.user.id,
      title: 'Untitled Story',
      // New stories are attributed by default; the author can switch to anonymous
      showAuthor: true,
      content: '<h2>Chapter 1</h2><p></p>',
      chapters: {
        create: {
          title: 'Chapter 1',
          order: 1,
          content: '<p></p>',
        },
      },
    },
  })

  redirect(`/write/${story.id}`)
}
