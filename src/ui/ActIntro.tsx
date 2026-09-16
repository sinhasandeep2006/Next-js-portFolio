'use client'
import { Display } from './Display'
import { reveal } from '@/scroll/progress'

/**
 * The chapter card that opens an act.
 *
 * Every act past the identity sequence begins the same way — the display
 * heading alone on the ground — and then hands the viewport over to its own
 * content. Sharing the entrance is what makes sixteen different mechanics read
 * as one document rather than sixteen pages.
 *
 * It clears by `out`, expressed in act progress, so an act can hold its title
 * for as long as its content needs.
 */
export function ActIntro({
  serif,
  grotesk,
  eyebrow,
  sub,
  progress,
  out = 0.3,
}: {
  serif: string
  grotesk: string
  eyebrow?: string
  sub?: string
  progress: number
  /** Act progress at which the title has fully cleared. */
  out?: number
}) {
  const gone = reveal(progress, out * 0.55, out)
  // The entrance runs in the first third of the title's own hold, so the lines
  // have finished rising well before `gone` starts taking the title away.
  const arriving = reveal(progress, 0, out * 0.35)

  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center px-[4vw]"
      style={{
        opacity: 1 - gone,
        // Recedes rather than sliding: the content that follows arrives in the
        // same plane, so the title reads as having been passed through.
        transform: `scale(${1 - gone * 0.08}) translateY(${gone * -3}vh)`,
      }}
    >
      <Display serif={serif} grotesk={grotesk} eyebrow={eyebrow} sub={sub} t={arriving} />
    </div>
  )
}
