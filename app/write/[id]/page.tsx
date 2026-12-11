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

  // The writer's series, with the book numbers used by their other stories
  const series = await prisma.series.findMany({
    where: { userId: session.user.id },
    orderBy: { title: 'asc' },
    select: { id: true, title: true, stories: { where: { id: { not: story.id } }, select: { seriesOrder: true } } },
  })
  const seriesOptions = series.map((s) => ({
    id: s.id,
    title: s.title,
    usedOrders: s.stories.map((b) => b.seriesOrder).filter((n): n is number => n !== null),
  }))

  return (
    <div className="min-h-screen bg-white">
      <WriteStoryForm story={story} seriesOptions={seriesOptions} />
    </div>
  )
}
