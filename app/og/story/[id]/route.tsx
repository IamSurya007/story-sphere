import { coverDataUrl, siteImage, storyImage } from '@/lib/og-image'

export const runtime = 'edge'

// Link-preview image for a story. The edge runtime can't use Prisma, so the
// public details come from /api/og/story/[id]; anything not public gets the
// plain site image.
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const res = await fetch(new URL(`/api/og/story/${encodeURIComponent(params.id)}`, req.url), { cache: 'no-store' })
    if (!res.ok) return siteImage()
    const story = await res.json()
    return storyImage({ ...story, cover: await coverDataUrl(story.coverUrl) })
  } catch {
    return siteImage()
  }
}
