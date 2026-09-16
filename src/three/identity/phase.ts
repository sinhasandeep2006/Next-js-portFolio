import { clamp01 } from '@/scroll/progress'
import type { Phase } from './buffers'

/** Each leg of the chain: which act drives it, and what it blends between. */
export const LEGS: { act: string; from: Phase; to: Phase }[] = [
  { act: '02-initialization', from: 'scattered', to: 'lattice' },
  { act: '03-data', from: 'lattice', to: 'lattice' },
  { act: '04-portrait', from: 'lattice', to: 'portrait' },
  { act: '05-shatter', from: 'portrait', to: 'shatter' },
  { act: '07-projects', from: 'shatter', to: 'project' },
]

/**
 * Resolves the current pair of buffers and the mix between them from act
 * progress.
 *
 * A leg only becomes eligible once every earlier leg has completed. Act ranges
 * overlap by one viewport, so without that gate the shatter would begin while
 * the portrait was still assembling — the portrait would never be seen whole,
 * which is the one thing this act exists to show.
 */
export function blendFor(progresses: Record<string, number>) {
  let active: { from: Phase; to: Phase; mix: number } = {
    from: 'scattered',
    to: 'scattered',
    mix: 0,
  }

  for (const leg of LEGS) {
    const p = clamp01(progresses[leg.act] ?? 0)
    if (p > 0) active = { from: leg.from, to: leg.to, mix: p }
    // Stop at the first incomplete leg: later legs are not yet eligible.
    if (p < 1) break
  }
  return active
}

/**
 * The act across which the field retires.
 *
 * It is deliberately NOT one of the legs — the chain of shapes ends at the
 * shatter, and this is the act the leftovers fade out under. Particles.tsx has
 * to sample this act's progress explicitly for that reason; reading only the
 * legs leaves it undefined and the field never fades at all.
 */
export const RETIRE_ACT = '06-experience'

/** Ceiling on field opacity. It is a backdrop, never a competitor to type. */
export const FIELD_MAX_OPACITY = 0.5

/**
 * How present the particle field should be, given act progress.
 *
 * Three regimes, and the third is the one that matters: the field wakes over
 * the first act of the thread, holds through the portrait and the shatter, and
 * then *retires* across the projects act. Without the retirement it keeps its
 * final opacity for the rest of the document — the plane of particles ends up
 * sitting on top of the architecture diagram, the deploy terminal and the
 * contact screen, where it is pure noise over text meant to be read.
 */
export function fieldOpacity(progresses: Record<string, number>): number {
  const awake = Math.max(0, ...LEGS.map((l) => clamp01(progresses[l.act] ?? 0)))


  // Retirement begins the moment the narrative does, at the first act after the
  // shatter. The field's job ends when the figure comes apart; carrying it any
  // further means every word of the experience and work chapters is read
  // through a snowstorm, which is what it looked like.
  const last = clamp01(progresses[RETIRE_ACT] ?? 0)
  const retire = 1 - clamp01(last / 0.35)

  return Math.min(FIELD_MAX_OPACITY, awake * 2.5) * retire
}
