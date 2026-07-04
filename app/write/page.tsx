import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { WriteStoryForm } from '@/components/write-story-form'

export default async function WritePage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <div className="min-h-screen bg-white">
      <WriteStoryForm />
    </div>
  )
}
