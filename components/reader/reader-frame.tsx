'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Type } from 'lucide-react'

type Size = 's' | 'm' | 'l' | 'xl'
type Font = 'sans' | 'serif'
type Theme = 'light' | 'sepia' | 'dark'
interface Prefs {
  size: Size
  font: Font
  theme: Theme
}

const STORAGE_KEY = 'storysphere:reader'
const DEFAULTS: Prefs = { size: 'm', font: 'sans', theme: 'light' }

// Applied through data attributes so the chapter itself stays server-rendered
const CSS = `
[data-rs-size="s"] .story-content { font-size: 1rem; }
[data-rs-size="l"] .story-content { font-size: 1.3rem; }
[data-rs-size="xl"] .story-content { font-size: 1.5rem; line-height: 1.75; }
[data-rs-font="serif"] .story-content { font-family: Georgia, 'Noto Serif', 'Times New Roman', serif; }

[data-rs-theme="sepia"] article { background: #f6efe0; border-color: #e6d9bd; }
[data-rs-theme="sepia"] article h1,
[data-rs-theme="sepia"] .story-content h2,
[data-rs-theme="sepia"] .story-content h3 { color: #3e2f23; }
[data-rs-theme="sepia"] .story-content,
[data-rs-theme="sepia"] .author-note p { color: #5b4636; }

[data-rs-theme="dark"] article { background: #18181b; border-color: #2e2e33; }
[data-rs-theme="dark"] article h1,
[data-rs-theme="dark"] .story-content h2,
[data-rs-theme="dark"] .story-content h3 { color: #fafafa; }
[data-rs-theme="dark"] article header { border-color: #2e2e33; }
[data-rs-theme="dark"] .story-content,
[data-rs-theme="dark"] .story-content blockquote,
[data-rs-theme="dark"] .author-note p { color: #d4d4d8; }
[data-rs-theme="dark"] .story-content blockquote,
[data-rs-theme="dark"] .author-note { background: rgba(139, 92, 246, 0.14); }
`

const SIZES: { value: Size; label: string; cls: string }[] = [
  { value: 's', label: 'Small text', cls: 'text-xs' },
  { value: 'm', label: 'Medium text', cls: 'text-sm' },
  { value: 'l', label: 'Large text', cls: 'text-base' },
  { value: 'xl', label: 'Extra large text', cls: 'text-lg' },
]
const THEMES: { value: Theme; label: string; swatch: string }[] = [
  { value: 'light', label: 'Light', swatch: 'bg-white text-gray-800' },
  { value: 'sepia', label: 'Sepia', swatch: 'bg-[#f6efe0] text-[#5b4636]' },
  { value: 'dark', label: 'Dark', swatch: 'bg-[#18181b] text-gray-100' },
]

/** Wraps the chapter with reader display settings: text size, font and page colour */
export function ReaderFrame({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS)
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
      setPrefs({ ...DEFAULTS, ...saved })
    } catch {
      /* ignore bad data */
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  const update = (patch: Partial<Prefs>) => {
    setPrefs((current) => {
      const next = { ...current, ...patch }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }

  const option = (active: boolean) =>
    `flex-1 rounded-md border px-2 py-1.5 transition-colors ${
      active ? 'border-accent-500 ring-1 ring-accent-400' : 'border-primary-200 hover:border-primary-300'
    }`

  return (
    <div data-rs-size={prefs.size} data-rs-font={prefs.font} data-rs-theme={prefs.theme}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div ref={panelRef} className="relative mb-2 flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label="Reading settings"
          title="Reading settings"
          className="flex items-center gap-1 rounded-lg border border-primary-200 bg-white px-2.5 py-1.5 text-sm text-primary-700 hover:bg-primary-50"
        >
          <Type size={15} /> Aa
        </button>

        {open && (
          <div className="absolute right-0 top-full z-20 mt-2 w-64 space-y-3 rounded-lg border border-primary-200 bg-white p-3 text-sm shadow-xl">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-primary-500">Text size</p>
              <div className="flex gap-1.5">
                {SIZES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    aria-label={s.label}
                    aria-pressed={prefs.size === s.value}
                    onClick={() => update({ size: s.value })}
                    className={`${option(prefs.size === s.value)} ${s.cls} font-medium text-primary-800`}
                  >
                    A
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-primary-500">Font</p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  aria-pressed={prefs.font === 'sans'}
                  onClick={() => update({ font: 'sans' })}
                  className={`${option(prefs.font === 'sans')} text-primary-800`}
                >
                  Sans
                </button>
                <button
                  type="button"
                  aria-pressed={prefs.font === 'serif'}
                  onClick={() => update({ font: 'serif' })}
                  className={`${option(prefs.font === 'serif')} text-primary-800`}
                  style={{ fontFamily: "Georgia, 'Noto Serif', serif" }}
                >
                  Serif
                </button>
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-primary-500">Page</p>
              <div className="flex gap-1.5">
                {THEMES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    aria-pressed={prefs.theme === t.value}
                    onClick={() => update({ theme: t.value })}
                    className={`${option(prefs.theme === t.value)} ${t.swatch}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {children}
    </div>
  )
}
