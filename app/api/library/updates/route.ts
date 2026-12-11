import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { countNewChapters } from '@/lib/reader'

export const dynamic = 'force-dynamic'

// New chapters in followed stories, for the badge in the navigation
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return Response.json({ count: 0 })
  const count = await countNewChapters(session.user.id)
  return Response.json({ count }, { headers: { 'Cache-Control': 'private, no-store' } })
}
