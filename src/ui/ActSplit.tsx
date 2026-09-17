'use client'
import type { ReactNode } from 'react'
import { Display } from './Display'
import { contentOpacity, reveal } from '@/scroll/progress'

/**
 * One screen per act: the heading on the left, the act's own work on the right.
 *
 * This replaces a full-viewport title card followed by a full-viewport body.
 * That arrangement cost two screens for every act — the reader scrolled past a
 * heading, then past the thing the heading named, and eleven acts became
 * twenty-two pages of the same rhythm. Holding both in one frame halves the
 * length of the document and lets the heading stay on screen as context while
 * its content plays, instead of being something you have already scrolled past.
 *
 * The two columns enter on a short stagger rather than together, so the eye is
 * given an order to read them in.
 */
export function ActSplit({
  eyebrow,
  serif,
  grotesk,
  sub,
  progress,
  children,
  /** Widen the heading column for acts whose content is narrow. */
  wide = false,
}: {
  eyebrow?: string
  serif: string
  grotesk: string
  sub?: string
  progress: number
  children: ReactNode
  wide?: boolean
}) {
  /**
   * The heading's entrance, timed to where the heading actually is.
   *
   * This used to run 0.02 → 0.12, which is before the reader can see any of
   * it. An act is in play for (height + one viewport) of scroll, and its
   * sticky frame only reaches the top of the screen at
   * `viewportH / (height + viewportH)` — between 0.33 and 0.40 for the acts
   * that use this layout. Measured on act 12 at 1440x900, the heading sits at
   * y=1224 at p=0.02 and y=999 at p=0.12: below the fold for the whole window.
   * The entrance was real, and nobody ever saw it.
   *
   * 0.20 is where the heading crosses the bottom edge; 0.36 is just before the
   * frame pins. So the lines rise as the act arrives and are at rest by the
   * time it settles, which is the moment the reader starts reading.
   */
  const headingIn = reveal(progress, 0.2, 0.36)
  const bodyIn = contentOpacity(progress, 0.2)

  return (
    // Below lg the columns stack and can run taller than a phone screen.
    // Centred, that overflow split both ways and pushed the eyebrow under the
    // site header; top-aligned, the heading always clears it.
    <div className="absolute inset-0 flex items-start lg:items-center">
      <div
        className={`mx-auto grid w-[min(94vw,88rem)] items-center gap-y-6 pt-16 lg:gap-y-10 lg:gap-x-14 lg:pt-0 ${
          wide ? 'lg:grid-cols-[minmax(22rem,40%)_1fr]' : 'lg:grid-cols-[minmax(19rem,32%)_1fr]'
        }`}
      >
        {/* No block-level slide here any more: the heading's own line masks
            carry the entrance, and sliding the wrapper as well would move the
            mask along with the type inside it — cancelling the effect and
            paying for two animations to see one. Opacity is the exit only. */}
        <div style={{ opacity: 1 - reveal(progress, 0.9, 1) }}>
          <Display
            eyebrow={eyebrow}
            serif={serif}
            grotesk={grotesk}
            sub={sub}
            align="left"
            size="column"
            t={headingIn}
          />
        </div>

        <div className="min-w-0" style={{ opacity: bodyIn }}>
          {children}
        </div>
      </div>
    </div>
  )
}
