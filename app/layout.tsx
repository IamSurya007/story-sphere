import type { Metadata } from 'next'
import { Inter, Playfair_Display, Outfit } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'
import { Navigation } from '@/components/navigation'
import LoadingIndicator from './loading-indicator'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair' })
const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit' })

export const metadata: Metadata = {
  title: 'StorySphere - Your Private Journaling Space',
  description: 'A calm, minimal platform for reflection and storytelling',
  icons:{
    icon: '/icon.png',
    shortcut: "/icon.png",
    apple: "/icon.png"
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} ${outfit.variable}`}>
      <body>
        <Providers>
          <LoadingIndicator/>
          <Navigation />
          <main className="min-h-screen">{children}</main>
        </Providers>
      </body>
    </html>
  )
}






