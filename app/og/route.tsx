import { siteImage } from '@/lib/og-image'

export const runtime = 'edge'

// Default link-preview image for the site
export function GET() {
  return siteImage()
}
