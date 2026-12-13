import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Private, signed-in-only and API pages; /og stays open for link previews
      disallow: ['/api/', '/write', '/me', '/library', '/settings', '/auth/'],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}
