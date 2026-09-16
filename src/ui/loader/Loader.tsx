'use client'
import { useEffect, useRef, useState } from 'react'
import { formatCount, loaderCount, wordIndexAt } from './progress'
import { identity, loaderPhrase } from '@/content/content'

/**
 * Entry loader.
 *
 * A rolling phrase in an inverted band at centre, and a full-width rule at the
 * foot whose leading edge carries the count — so the number is attached to the
 * thing it describes rather than floating beside it.
 *
 * The count tracks genuine readiness (document load plus the portrait decode)
 * floored by a minimum duration, so it reads as deliberate and can never show
 * 100 before the page actually is ready.
 *
 * Note on the inverted band: elsewhere in this system inversion is reserved for
 * failure. The loader is the one sanctioned exception — it runs before the site
 * exists, never alongside a failure state, so the two cannot be confused.
 */
/** Vertical distance between rolling words, in em. Must exceed the glyph box. */
const STEP_EM = 1.32
/** Visible window height, in em. Shorter than a step, so neighbours are clipped. */
const WINDOW_EM = 1

export function Loader() {
  const [count, setCount] = useState(0)
  const [lifting, setLifting] = useState(false)
  const [gone, setGone] = useState(false)
  const assetRatio = useRef(0)

  useEffect(() => {
    // Reduced motion gets no entry gate at all: a blocking animated screen is
    // precisely what that preference asks us not to do.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setGone(true)
      document.body.dataset.loading = 'false'
      return
    }

    document.body.dataset.loading = 'true'

    const signals: Promise<unknown>[] = [
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((r) => window.addEventListener('load', r, { once: true })),
    ]
    if (identity.portrait) {
      const img = new Image()
      img.src = identity.portrait
      signals.push(img.decode().catch(() => undefined))
    }

    let settled = 0
    for (const s of signals) {
      void s.then(() => {
        settled++
        assetRatio.current = settled / signals.length
      })
    }

    const start = performance.now()
    let frame = 0
    const tick = () => {
      const n = loaderCount(performance.now() - start, assetRatio.current)
      setCount(n)
      if (n >= 100) {
        setLifting(true)
        window.setTimeout(() => {
          setGone(true)
          document.body.dataset.loading = 'false'
        }, 900)
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      document.body.dataset.loading = 'false'
    }
  }, [])

  if (gone) return null

  const wordIndex = wordIndexAt(count, loaderPhrase.words.length)

  return (
    <div
      data-loader
      data-loader-state={lifting ? 'lifting' : 'loading'}
      aria-hidden={lifting}
      className={`fixed inset-0 z-[10000] bg-ramp-0 transition-[clip-path,opacity] duration-[900ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
        lifting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{ clipPath: lifting ? 'inset(0 0 100% 0)' : 'inset(0 0 0% 0)' }}
    >
      <p className="absolute left-8 top-8 font-mono text-[11px] tracking-[0.28em] text-ramp-5 sm:left-12 sm:top-10">
        {identity.name}
      </p>

      {/* Centre band. The roller is clipped to exactly one line, so words
          arrive and leave rather than stacking. */}
      <div className="absolute inset-0 flex items-center justify-center px-4 sm:px-6">
        {/* The clamp minimum has to be small enough that the longest phrase
            still fits a 390px viewport — the band is sized by its widest word,
            so an over-large minimum overflows the page horizontally. */}
        <div className="inline-flex max-w-full items-center gap-[0.3em] bg-ramp-8 px-[0.42em] py-[0.1em] font-grotesk text-[clamp(0.95rem,5.4vw,4.4rem)] font-medium tracking-[-0.035em] text-ramp-0">
          <span style={{ lineHeight: WINDOW_EM }}>{loaderPhrase.prefix}</span>

          <span
            className="relative inline-block overflow-hidden align-middle"
            // The window is shorter than each line box, so a neighbouring
            // word's ascenders and descenders are clipped away rather than
            // peeking above and below the current one.
            style={{ height: `${WINDOW_EM}em` }}
            data-loader-word={loaderPhrase.words[wordIndex]}
            aria-live="polite"
          >
            {/* Invisible sizer: holds the band at the width of the longest
                word so the band does not jitter as words change. */}
            <span className="invisible block whitespace-nowrap" aria-hidden="true">
              {loaderPhrase.words.reduce((a, b) => (b.length > a.length ? b : a))}
            </span>

            <span
              className="absolute inset-x-0 top-0 transition-transform duration-[520ms] ease-[cubic-bezier(0.76,0,0.24,1)]"
              style={{
                // Centre the active line inside the shorter window.
                transform: `translateY(${-wordIndex * STEP_EM - (STEP_EM - WINDOW_EM) / 2}em)`,
              }}
            >
              {loaderPhrase.words.map((w) => (
                <span
                  key={w}
                  className="block whitespace-nowrap"
                  style={{ height: `${STEP_EM}em`, lineHeight: `${STEP_EM}` }}
                >
                  {w}
                </span>
              ))}
            </span>
          </span>
        </div>
      </div>

      {/* Foot rule. The count rides the leading edge of the fill.
          The label must be absolutely positioned, not relative: a relative
          block is full-width, so translateX(-100%) would shift it by the whole
          viewport rather than by its own text width. */}
      <div className="absolute inset-x-0 bottom-0 pb-3">
        <div className="relative mb-3 h-4 overflow-hidden">
          <p
            className="absolute whitespace-nowrap pr-3 font-mono text-[11px] tracking-[0.12em] text-ramp-6 transition-[left] duration-200 ease-out"
            role="status"
            aria-live="polite"
            // Pulled left by its own width, so at a low count it would sit off
            // the left edge and widen the document. The floor keeps it on
            // screen; the label catches up with the fill as the count rises.
            style={{ left: `max(9rem, ${count}%)`, transform: 'translateX(-100%)' }}
          >
            Loading <sup className="ml-0.5 text-ramp-8">({formatCount(count)})</sup>
          </p>
        </div>

        <span className="relative block h-px w-full bg-ramp-2">
          <span
            className="absolute inset-y-0 left-0 bg-ramp-8 transition-[width] duration-200 ease-out"
            style={{ width: `${count}%` }}
          />
        </span>
      </div>
    </div>
  )
}
