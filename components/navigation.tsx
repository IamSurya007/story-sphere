'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'
import { usePathname } from 'next/navigation'
import { Menu, X, PenLine, BookOpen, Users, LogOut, UserRound, Library } from 'lucide-react'

export function Navigation() {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [newChapters, setNewChapters] = useState(0)

  // New chapters in followed stories; refreshed on each page change
  useEffect(() => {
    if (!session) return
    let cancelled = false
    fetch('/api/library/updates')
      .then((r) => (r.ok ? r.json() : { count: 0 }))
      .then((d: { count?: number }) => !cancelled && setNewChapters(d.count ?? 0))
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [session, pathname])

  // Write/edit pages have their own full-screen layout — hide the global nav
  if (pathname.startsWith('/write')) return null

  const isActive = (path: string) => pathname === path

  const navLinks: { href: string; label: string; icon: React.ReactNode; badge?: number }[] = [
    { href: '/write', label: 'Write', icon: <PenLine size={16} /> },
    { href: '/me', label: 'My Stories', icon: <BookOpen size={16} /> },
    { href: '/stories', label: 'Discover', icon: <Users size={16} /> },
    { href: '/library', label: 'Library', icon: <Library size={16} />, badge: newChapters },
    { href: '/settings/profile', label: 'Profile', icon: <UserRound size={16} /> },
  ]

  if (status === 'loading') {
    return (
      <nav className="sticky top-0 z-50 border-b border-primary-200 bg-background backdrop-blur-sm">
        <div className="mx-auto max-w-4xl px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="font-serif text-2xl text-primary-800">StorySphere</Link>
            <div className="h-6 w-20 animate-pulse rounded bg-primary-100" />
          </div>
        </div>
      </nav>
    )
  }

  if (!session) {
    return (
      <nav className="sticky top-0 z-50 border-b border-primary-200 bg-background backdrop-blur-sm">
        <div className="mx-auto max-w-4xl px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="font-serif text-2xl text-primary-800">StorySphere</Link>
            <div className="flex items-center gap-3">
              <Link href="/auth/signin" className="text-sm text-primary-700 transition-colors hover:text-primary-900">
                Sign In
              </Link>
              <Link
                href="/auth/signup"
                className="rounded-lg bg-accent-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-accent-700"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>
    )
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-primary-200 bg-background backdrop-blur-sm">
      <div className="mx-auto max-w-4xl px-4 py-3">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-serif text-2xl text-primary-800">StorySphere</Link>

          {/* Desktop links */}
          <div className="hidden items-center gap-1 sm:flex">
            {navLinks.map(({ href, label, badge }) => (
              <Link
                key={href}
                href={href}
                className={`rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive(href)
                    ? 'bg-primary-100 text-primary-900 font-medium'
                    : 'text-primary-700 hover:text-primary-900 hover:bg-primary-50'
                }`}
              >
                {label}
                {!!badge && (
                  <span
                    className="ml-1.5 rounded-full bg-accent-600 px-1.5 py-0.5 text-[10px] font-semibold text-white"
                    aria-label={`${badge} new ${badge === 1 ? 'chapter' : 'chapters'}`}
                  >
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </Link>
            ))}
            <button
              onClick={() => signOut()}
              className="ml-2 rounded-lg px-3 py-2 text-sm text-primary-600 transition-colors hover:bg-primary-50 hover:text-primary-900"
            >
              Sign Out
            </button>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-primary-700 transition-colors hover:bg-primary-100 sm:hidden"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div className="border-t border-primary-100 bg-background px-4 pb-4 pt-2 sm:hidden">
          {navLinks.map(({ href, label, icon, badge }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition-colors ${
                isActive(href)
                  ? 'bg-primary-100 text-primary-900 font-medium'
                  : 'text-primary-700 hover:bg-primary-50'
              }`}
            >
              {icon}
              {label}
              {!!badge && (
                <span
                  className="ml-1.5 rounded-full bg-accent-600 px-1.5 py-0.5 text-[10px] font-semibold text-white"
                  aria-label={`${badge} new ${badge === 1 ? 'chapter' : 'chapters'}`}
                >
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </Link>
          ))}
          <button
            onClick={() => { signOut(); setMenuOpen(false) }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-primary-600 transition-colors hover:bg-primary-50"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      )}
    </nav>
  )
}
