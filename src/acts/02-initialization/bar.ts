import { clamp01 } from '@/scroll/progress'

const CELLS = 10

/**
 * A visual transition, not a loading screen - the site is already interactive,
 * and this completes as fast as the visitor scrolls.
 */
export function barFor(progress: number) {
  const p = clamp01(progress)
  const filled = Math.round(p * CELLS)
  const label =
    p >= 1 ? 'SYSTEM READY.'
    : p >= 0.66 ? 'Loading projects...'
    : p >= 0.33 ? 'Loading experience...'
    : 'Loading identity...'

  return {
    blocks: '\u25A0'.repeat(filled) + '\u25A1'.repeat(CELLS - filled),
    pct: Math.round(p * 100),
    label,
  }
}
