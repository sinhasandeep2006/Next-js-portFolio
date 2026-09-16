'use client'
import { useEffect } from 'react'
import { CHAPTER_TINT } from '@/design/tokens'
import { useCurrentChapter } from './useCurrentChapter'

/**
 * Writes the current chapter's two hues onto the document root, where the
 * fixed .wash layer and every accent-coloured element read them.
 *
 * Setting two variables is deliberately all this does: the cross-fade lives in
 * the CSS transition on :root, so the animation runs off the main thread and
 * no component re-renders while the colour changes.
 */
export function ChapterTint() {
  const chapter = useCurrentChapter()

  useEffect(() => {
    const tint = CHAPTER_TINT[chapter.label]
    if (!tint) return
    const root = document.documentElement
    root.style.setProperty('--tint-a', tint[0])
    root.style.setProperty('--tint-b', tint[1])
  }, [chapter.label])

  return <div className="wash" aria-hidden="true" data-tint={chapter.label} />
}
