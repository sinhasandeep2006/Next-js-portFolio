import type { CSSProperties, ReactNode } from 'react'
import { DISPLAY } from '@/design/tokens'
import { clamp01 } from '@/scroll/progress'

/**
 * Padding that opens the mask.
 *
 * Every display step sets leading below 1, so the line box is *shorter* than
 * the glyphs it contains and the type overflows it above and below. An
 * overflow-hidden wrapper would shave the ascenders and descenders off. The
 * padding gives the mask room to clear them and the matching negative margin
 * takes it straight back out of the layout, so nothing moves.
 *
 * In em, resolved against the wrapper's own font-size — which is why the size
 * is set on the wrapper and inherited, rather than set on the line itself.
 */
const PAD = '0.2em'

/** Distance the line travels, as a share of its own height. */
const TRAVEL = 150

/** ease-out: fast at the start, settling at the end. Entering motion. */
const ease = (x: number) => 1 - (1 - clamp01(x)) ** 3

/**
 * One line of the heading, rising out of its own mask.
 *
 * TRAVEL is 150 rather than 100 because the mask is taller than the line by
 * PAD at both ends; at exactly 100% the line would still be showing inside the
 * bottom padding instead of being fully clear of the window.
 */
function MaskedLine({
  children,
  className,
  size,
  leading,
  pullUp = false,
  t,
  transitionMs,
}: {
  children: ReactNode
  className: string
  size: string
  leading: string
  /** The grotesk line's hairline overlap with the serif above it. */
  pullUp?: boolean
  t: number
  transitionMs?: number
}) {
  const style: CSSProperties = {
    fontSize: size,
    paddingTop: PAD,
    paddingBottom: PAD,
    // The pull-up rides along with the padding cancellation, so the two lines
    // keep the exact spacing they had before the mask existed.
    marginTop: pullUp ? `calc(-0.03em - ${PAD})` : `-${PAD}`,
    marginBottom: `-${PAD}`,
  }

  return (
    <span className="line-mask block overflow-hidden" style={style}>
      <span
        className={className}
        style={{
          lineHeight: leading,
          transform: `translateY(${(1 - ease(t)) * TRAVEL}%)`,
          transition: transitionMs ? `transform ${transitionMs}ms cubic-bezier(0.22,1,0.36,1)` : undefined,
        }}
      >
        {children}
      </span>
    </span>
  )
}

/**
 * The display heading, used by every act.
 *
 * Two lines in two voices: the first in a high-contrast serif, the second in a
 * heavy grotesk, set at the same optical size with leading tight enough that
 * the pair reads as one object. The contrast between the two faces is what
 * carries the page — a single typeface at this scale reads as a banner, while
 * the pairing reads as an editorial spread.
 *
 * Both lines are kept in one <h2> so screen readers announce a single heading;
 * the visual split is presentational only. That is also why the entrance masks
 * whole lines rather than splitting the text into words or characters: a split
 * would put every glyph in its own element and hand a screen reader sixteen
 * headings made of letters.
 */
export function Display({
  serif,
  grotesk,
  eyebrow,
  sub,
  align = 'center',
  size = 'full',
  as: Heading = 'h2',
  t = 1,
  transitionMs,
  children,
}: {
  serif: string
  grotesk: string
  eyebrow?: string
  /** Rendered in the chapter's own colour, beneath the heading. */
  sub?: string
  align?: 'center' | 'left'
  /**
   * 'hero' is the name on the opening screen; 'full' fills the viewport;
   * 'column' is scaled for a side column, where viewport-relative sizes would
   * otherwise overflow the track they sit in.
   */
  size?: keyof typeof DISPLAY
  /** The opening screen owns the page's only h1; every act heading is an h2. */
  as?: 'h1' | 'h2'
  /**
   * Entrance, 0…1. The lines rise out of their masks across it.
   *
   * Defaults to 1 — fully arrived — so a heading with no entrance to drive it
   * simply renders, and nothing has to opt out.
   */
  t?: number
  /**
   * Animate the entrance on a clock instead of scrubbing it.
   *
   * Scroll-driven headings leave this unset: `t` already tracks the scroll, and
   * a transition on top of it would lag the wheel. It is for the one heading
   * that arrives on page load rather than on scroll.
   */
  transitionMs?: number
  children?: ReactNode
}) {
  const centred = align === 'center'
  const step = DISPLAY[size]
  // The grotesk line follows the serif rather than arriving with it, which
  // gives the eye an order to read the pair in. Lagging the progress is what
  // makes one stagger value work for both the scrubbed and the timed entrance.
  const tGrotesk = clamp01((t - 0.18) / 0.82)

  return (
    <div className={centred ? 'text-center' : 'text-left'}>
      {eyebrow && (
        <p className="mb-4 font-mono lg:mb-6 text-label uppercase tracking-eyebrow text-ramp-5">
          {eyebrow}
        </p>
      )}

      <Heading className="text-ramp-8">
        <MaskedLine
          className="block font-serif font-normal tracking-[-0.01em]"
          size={step.serif}
          leading={step.serifLeading}
          t={t}
          transitionMs={transitionMs}
        >
          {serif}
        </MaskedLine>
        {/* A slight pull-up leaves a hairline gap. League Spartan's caps ride
            high, so anything past about -0.05em collides the two lines. */}
        <MaskedLine
          className="block font-grotesk font-extrabold uppercase tracking-display"
          size={step.grotesk}
          leading={step.groteskLeading}
          pullUp
          t={tGrotesk}
          transitionMs={transitionMs}
        >
          {grotesk}
        </MaskedLine>
      </Heading>

      {sub && (
        <p
          className="mt-4 font-grotesk lg:mt-7 text-[clamp(0.95rem,1.5vw,1.25rem)] font-medium"
          style={{
            color: 'var(--tint-b)',
            // One beat behind the grotesk line, for the same reason.
            opacity: clamp01((t - 0.4) / 0.6),
            transition: transitionMs ? `opacity ${transitionMs}ms ease-out` : undefined,
          }}
        >
          {sub}
        </p>
      )}

      {children}
    </div>
  )
}
