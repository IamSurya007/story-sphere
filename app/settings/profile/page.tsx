import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { ProfileForm } from '@/components/profile-form'

export default async function ProfileSettingsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    redirect('/auth/signin')
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, handle: true, bio: true, email: true },
  })
  if (!user) {
    redirect('/auth/signin')
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <h1 className="mb-1 font-serif text-3xl text-primary-900 sm:text-4xl">Your author profile</h1>
      <p className="mb-8 text-sm text-primary-600 sm:text-base">
        This is how readers see you on stories where you choose to show your name.
      </p>
      <ProfileForm
        initial={{
          name: user.name ?? '',
          handle: user.handle ?? '',
          bio: user.bio ?? '',
        }}
      />
    </div>
  )
}
