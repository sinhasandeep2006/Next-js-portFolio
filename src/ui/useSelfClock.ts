'use client'
import { useEffect, useRef, useState } from 'react'

/** How often the clock reports, in ms. */
const TICK_MS = 100

/**
 * Milliseconds elapsed since `running` became true.
 *
 * For sequences that should play themselves once the reader arrives rather than
 * being scrubbed by scroll position. Scrubbing makes the reader responsible for
 * animating the thing, and a build or a terminal session then only looks right
 * at one scroll speed.
 *
 * The clock resets whenever `running` goes false, so leaving an act and coming
 * back replays the sequence instead of finding it already over.
 *
 * It reports on a coarse tick rather than every animation frame: consumers here
 * advance text by whole lines, so sixty updates a second would be sixty renders
 * to show the same output.
 */
export function useSelfClock(running: boolean, capMs = Infinity): number {
  const [elapsed, setElapsed] = useState(0)
  const start = useRef<number | null>(null)

  useEffect(() => {
    if (!running) {
      start.current = null
      setElapsed(0)
      return
    }

    // An autoplaying sequence is exactly what a motion preference is about, so
    // present the finished state rather than performing it.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setElapsed(Number.isFinite(capMs) ? capMs : 10 * 60_000)
      return
    }

    start.current = performance.now()
    const id = window.setInterval(() => {
      if (start.current === null) return
      const next = performance.now() - start.current
      setElapsed(Math.min(next, capMs))
      if (next >= capMs) window.clearInterval(id)
    }, TICK_MS)

    return () => window.clearInterval(id)
  }, [running, capMs])

  return elapsed
}
