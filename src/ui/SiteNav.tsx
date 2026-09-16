'use client'
import { useEffect, useState } from 'react'
import { ACTS, CHAPTER_LABELS } from '@/acts/registry'
import { scrollToId } from '@/scroll/LenisProvider'
import { useCurrentChapter } from './useCurrentChapter'

/**
 * One link per chapter, targeting the first act that opens it. Derived from the
 * registry, so reordering acts moves the links with them. CONTACT shares its act
 * with NOTES, so it targets an anchor inside that act instead.
 */
const ITEMS = Object.entries(CHAPTER_LABELS)
  .filter(([id]) => id !== 'IDENTITY')
  .map(([id, c]) => ({
    ...c,
    target:
      id === 'CONTACT'
        ? 'contact'
        : ACTS.find((a) => a.chapters.some((ch) => ch.id === id))!.id,
  }))

export function SiteNav() {
  const current = useCurrentChapter()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const go = (e: React.MouseEvent, target: string) => {
    e.preventDefault()
    setOpen(false)
    scrollToId(target)
  }

  return (
    <>
      <ul className="pointer-events-auto hidden items-center gap-5 xl:flex">
        {ITEMS.map((item) => {
          const on = current.label === item.label
          return (
            <li key={item.label}>
              <a
                href={`#${item.target}`}
                onClick={(e) => go(e, item.target)}
                aria-current={on ? 'true' : undefined}
                className="font-mono text-[10px] uppercase tracking-[0.2em] transition-colors hover:text-ramp-8"
                style={{ color: on ? 'var(--tint-b)' : 'var(--color-ramp-5)' }}
              >
                {item.label}
              </a>
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="site-menu"
        className="pointer-events-auto font-mono text-[10px] uppercase tracking-[0.24em] text-ramp-7 hover:text-ramp-8 xl:hidden"
      >
        {open ? 'Close' : 'Menu'}
      </button>

      {open && (
        <div
          id="site-menu"
          className="pointer-events-auto fixed inset-x-0 top-[4.5rem] h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-ramp-2 bg-ramp-0 xl:hidden"
        >
          <ul className="mx-auto grid w-[min(94vw,88rem)] py-4 sm:grid-cols-2 sm:gap-x-10">
            {ITEMS.map((item) => {
              const on = current.label === item.label
              return (
                <li key={item.label} className="border-b border-ramp-2 last:border-b-0">
                  <a
                    href={`#${item.target}`}
                    onClick={(e) => go(e, item.target)}
                    aria-current={on ? 'true' : undefined}
                    className="flex items-baseline gap-4 py-3.5"
                  >
                    <span className="font-mono text-[10px] tracking-[0.2em] text-ramp-4">{item.n}</span>
                    <span
                      className="font-grotesk text-[1.4rem] font-extrabold uppercase tracking-[-0.02em]"
                      style={{ color: on ? 'var(--tint-b)' : 'var(--color-ramp-8)' }}
                    >
                      {item.label}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </>
  )
}
