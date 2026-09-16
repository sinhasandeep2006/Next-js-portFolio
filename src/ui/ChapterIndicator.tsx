'use client'
import { CHAPTER_LABELS } from '@/acts/registry'
import { useCurrentChapter } from './useCurrentChapter'

const TOTAL = String(Object.keys(CHAPTER_LABELS).length).padStart(2, '0')

/**
 * Derives from the registry rather than hardcoding "01 / 09", and advances on
 * chapter change rather than act change, since several acts share a chapter.
 */
export function ChapterIndicator() {
  const chapter = useCurrentChapter()

  return (
    <div
      className="pointer-events-none fixed bottom-6 right-6 z-50 font-mono text-[11px] tracking-[0.18em] text-ramp-5"
      data-chapter={chapter.label}
    >
      <span className="text-ramp-8">{chapter.n}</span>
      <span className="mx-2 text-ramp-4">/</span>
      <span>{TOTAL}</span>
      <span className="ml-4 text-ramp-6">{chapter.label}</span>
    </div>
  )
}
