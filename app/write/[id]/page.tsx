import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import dynamic from 'next/dynamic'

const WriteStoryForm = dynamic(
  () => import('@/components/write-story-form'),
  { ssr: false }
)

export default async function EditStoryPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/signin')
  }

  const story = await prisma.story.findUnique({
    where: { id: params.id },
    include: {
      chapters: {
        orderBy: { order: 'asc' },
      },
      notes: true,
    },
  })

  if (!story || story.userId !== session.user.id) {
    redirect('/me')
  }

  return (
    <div className="min-h-screen bg-white">
      <WriteStoryForm story={story} />
    </div>
  )
}
