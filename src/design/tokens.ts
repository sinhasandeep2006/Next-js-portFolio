/**
 * The single source of colour for the entire application — DOM and WebGL alike.
 * A raw hex literal anywhere else in src/ is a defect.
 *
 * The ramp is the neutral spine: surfaces, rules, and body copy. It is cooled
 * with a blue-violet cast so it sits inside the accent spectrum rather than
 * fighting it, and still carries structure through luminance alone.
 *
 * Steps 4 upward are measured against step 0 and clear WCAG AA for normal text
 * (4.5:1). That is not decorative precision: almost every label on this site is
 * 9-11px mono, and the previous step 4 sat at 2.4:1 — unreadable at any size.
 * Anything below step 4 is a surface or a rule, never type.
 *
 * Hue lives in ACCENT, not here.
 */
export const RAMP = [
  '#07070E', // 0 — canvas
  '#191925', // 1 — raised surface
  '#38384A', // 2 — hairline, inactive border
  '#515169', // 3 — strong border, disabled text
  '#767694', // 4 — idle text  (4.6:1 on canvas — AA at any size)
  '#8E8EAE', // 5 — secondary text (6.3:1)
  '#ADADCD', // 6 — body text (9.2:1)
  '#D0D0E7', // 7 — emphasis
  '#F4F3FF', // 8 — active / live
] as const

/**
 * The accent spectrum. Ordered as a gradient sweep, so a value can be picked by
 * position (a face mapped top to bottom, a progress bar, a stage index) and the
 * result always reads as one continuous system rather than arbitrary colours.
 */
export const ACCENT = {
  indigo: '#787BF3',
  violet: '#A855F7',
  magenta: '#EC4899',
  cyan: '#22D3EE',
  mint: '#34D399',
  amber: '#F59E0B',
  ember: '#F97316',
} as const

/** The sweep, in order. Index 0 is coolest. */
export const SPECTRUM = [
  ACCENT.cyan,
  ACCENT.indigo,
  ACCENT.violet,
  ACCENT.magenta,
] as const

/**
 * Linear-interpolated spectrum sample. `t` runs 0…1 across the sweep.
 *
 * `lighten` mixes toward white, for marks that must stay legible on top of the
 * coloured ground rather than sinking into it.
 */
export function spectrumAt(t: number, lighten = 0): string {
  const clamped = Number.isNaN(t) ? 0 : Math.min(1, Math.max(0, t))
  const scaled = clamped * (SPECTRUM.length - 1)
  const i = Math.min(SPECTRUM.length - 2, Math.floor(scaled))
  const f = scaled - i
  const parse = (hex: string) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]
  const [r1, g1, b1] = parse(SPECTRUM[i])
  const [r2, g2, b2] = parse(SPECTRUM[i + 1])
  const l = Math.min(1, Math.max(0, Number.isNaN(lighten) ? 0 : lighten))
  const mix = (a: number, b: number) => {
    const blended = a + (b - a) * f
    return Math.round(blended + (255 - blended) * l)
  }
  return `rgb(${mix(r1, r2)}, ${mix(g1, g2)}, ${mix(b1, b2)})`
}

export type RampStep = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

export function ramp(step: RampStep): string {
  const i = Math.min(8, Math.max(0, Math.round(step)))
  return RAMP[i]
}

/**
 * Named roles, so components express intent rather than an index.
 *
 * Note what is absent: there is no text role below `idle`. Steps 1-3 are
 * surfaces and rules, and putting type in them — even a separator glyph —
 * lands under 3:1 on the canvas. src/design/tokens.test.ts and e2e/a11y.spec.ts
 * both fail if that happens.
 */
export const COLOR = {
  canvas: RAMP[0],
  surface: RAMP[1],
  hairline: RAMP[2],
  border: RAMP[3],
  idle: RAMP[4],
  body: RAMP[6],
  active: RAMP[8],
} as const

export const TIMING = {
  /** Live-state opacity breath. */
  breathMs: 2400,
  /** Success "room gets brighter" lift. */
  successLiftMs: 400,
  /** Failure inversion jitter, in frames. */
  failJitterFrames: 2,
  /** Auto-retry delay after a failed deploy, so inaction never traps anyone. */
  autoRetryMs: 4000,
  /** Parallax cap in pixels. The spec forbids aggressive mouse movement. */
  parallaxCapPx: 6,
} as const

export const TYPE = {
  mono: 'var(--font-mono)',
  grotesk: 'var(--font-grotesk)',
  serif: 'var(--font-serif)',
} as const

/**
 * The type scale. Same contract as RAMP: a raw font-size or letter-spacing
 * value anywhere else in src/ is a defect.
 *
 * It exists because the colours had a single source of truth and the type did
 * not — which produced nine fixed sizes, sixteen bespoke clamps and twenty
 * letter-spacings, nine of them applied to the same 10px mono label. That is
 * not a system, it is the same question answered nine times.
 *
 * `label` is the floor at 11px. Below that, uppercase mono on a dark ground
 * with wide tracking stops being readable and becomes texture.
 */
export const SIZE = {
  /** h3 and card headings. */
  title: 'clamp(1.4rem, 2.6vw, 2.1rem)',
  /** Opening paragraph of a section. */
  lead: '1rem',
  /** Prose. The floor for anything anyone is expected to read at length. */
  body: '0.9375rem',
  /** Terminal output and inline code. */
  code: '0.75rem',
  /** Uppercase mono labels, eyebrows, metadata. */
  label: '0.6875rem',
} as const

/**
 * The display pairs.
 *
 * Kept as explicit pairs rather than a ratio: League Spartan's caps sit
 * optically smaller than DM Serif Display's at the same pixel size, and the
 * correction is not constant across the range (1.11x at the clamp minimum,
 * 1.16x at the maximum). These numbers are tuned, not derived — recording them
 * here is what stops them being re-guessed at each call site.
 *
 * Leading tightens as the size grows, which is why it belongs to the step.
 */
export const DISPLAY = {
  /** The name, once, on the opening screen. */
  hero: {
    serif: 'clamp(3.4rem, 13vw, 12rem)',
    grotesk: 'clamp(3.8rem, 15.2vw, 14rem)',
    serifLeading: '0.88',
    groteskLeading: '0.84',
  },
  /** An act heading with the viewport to itself. */
  full: {
    serif: 'clamp(2.8rem, 9.6vw, 9rem)',
    grotesk: 'clamp(3.1rem, 11vw, 10.4rem)',
    serifLeading: '0.92',
    groteskLeading: '0.88',
  },
  /** An act heading sharing the frame with its content. */
  column: {
    serif: 'clamp(2rem, 4.4vw, 3.6rem)',
    grotesk: 'clamp(2.2rem, 5vw, 4.1rem)',
    serifLeading: '0.92',
    groteskLeading: '0.88',
  },
} as const

/**
 * Letter-spacing, by role rather than by eye.
 *
 * Display type is tracked in because tight setting is what makes very large
 * type read as one object; mono labels are tracked out because uppercase
 * needs the air. Body copy gets neither.
 */
export const TRACK = {
  display: '-0.035em',
  title: '-0.02em',
  body: '0',
  label: '0.22em',
  /** The widest role, reserved for eyebrows. */
  eyebrow: '0.3em',
} as const

/** Prose measure. Past this, a line runs longer than the eye can track back. */
export const MEASURE = '38rem'

/**
 * Per-chapter atmosphere.
 *
 * Each chapter lights the page from its own corner with its own pair of hues,
 * and the ground cross-fades as the reader crosses a chapter boundary. The
 * sequence is deliberately an arc rather than a rainbow: warm at the opening,
 * cooling through the system chapters where the work is most technical, and
 * warming again at the close, so colour tracks the narrative temperature
 * instead of merely cycling.
 */
export const CHAPTER_TINT: Record<string, readonly [string, string]> = {
  IDENTITY: [ACCENT.ember, ACCENT.amber],
  EXPERIENCE: [ACCENT.indigo, ACCENT.violet],
  WORK: [ACCENT.violet, ACCENT.magenta],
  SYSTEM: [ACCENT.cyan, ACCENT.indigo],
  BUILD: [ACCENT.mint, ACCENT.cyan],
  DEPLOY: [ACCENT.mint, ACCENT.amber],
  STACK: [ACCENT.indigo, ACCENT.violet],
  NOTES: [ACCENT.magenta, ACCENT.violet],
  CONTACT: [ACCENT.ember, ACCENT.magenta],
}
