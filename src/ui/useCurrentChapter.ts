'use client'
import { useScrollStore } from '@/scroll/store'
import { actProgress } from '@/scroll/progress'
import { ACTS, CHAPTER_LABELS, chapterFor } from '@/acts/registry'

/**
 * The chapter the reader is currently inside.
 *
 * Derived from whichever act's centre is nearest the viewport's centre, rather
 * than from a scroll threshold: acts overlap by a viewport, so a threshold
 * would flip the chapter while the previous act is still the one on screen.
 */
export function useCurrentChapter() {
  return useScrollStore((s) => {
    const centre = s.scrollY + s.viewportH / 2
    let best: { id: string; p: number; distance: number } | null = null

    for (const act of ACTS) {
      const range = s.ranges[act.id]
      if (!range) continue
      const actCentre = range.top + range.height / 2
      const distance = Math.abs(actCentre - centre)
      if (!best || distance < best.distance) {
        best = { id: act.id, p: actProgress(s.scrollY, range, s.viewportH), distance }
      }
    }
    return best ? chapterFor(best.id, best.p) : CHAPTER_LABELS.IDENTITY
  })
}
