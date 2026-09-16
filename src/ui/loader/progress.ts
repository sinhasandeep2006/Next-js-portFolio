/**
 * Loader counter arithmetic.
 *
 * The count must never jump backwards and never show 100 before the page is
 * genuinely ready — a loader that lies about readiness is the same dishonesty
 * the deploy terminal refuses.
 */

/**
 * Minimum time the loader stays up.
 *
 * Sized so the rolling phrase is actually readable: the words divide this
 * duration between them, so it must leave each one long enough to land. At five
 * words that is roughly 700ms each — brisk, but a phrase you can read rather
 * than a flicker.
 */
export const MIN_DURATION_MS = 3600

/**
 * The displayed count for a given moment.
 *
 * `elapsed` drives a floor so the counter always advances visibly even when
 * assets resolve instantly; `assetRatio` is real load progress. The lower of
 * the two wins, so the number can never outrun reality, and it is held below
 * 100 until assets are actually done.
 */
export function loaderCount(
  elapsedMs: number,
  assetRatio: number,
  minDuration = MIN_DURATION_MS,
): number {
  // Both inputs come from the browser (performance.now deltas, resource
  // counts) and either can arrive NaN; a NaN would render as "NaN%" on screen.
  const clamp = (n: number) => (Number.isNaN(n) ? 0 : Math.min(1, Math.max(0, n)))
  const timeRatio = clamp(elapsedMs / minDuration)
  const assets = clamp(assetRatio)
  const ratio = Math.min(timeRatio, assets)
  // Ease-out so the count decelerates into place rather than running linearly.
  const eased = 1 - Math.pow(1 - ratio, 2)
  const n = Math.floor(eased * 100)
  return ratio >= 1 ? 100 : Math.min(99, n)
}

/** Two-digit display form: 0 → "00", 7 → "07", 100 → "100". */
export function formatCount(n: number): string {
  return n >= 100 ? '100' : String(n).padStart(2, '0')
}

/**
 * The stage showing at a given count.
 *
 * Stages advance only forward, so a stage never reappears once passed — the
 * loader states what has resolved, not a decorative shuffle.
 */
export function stageAt<T extends { at: number }>(count: number, stages: readonly T[]): T {
  let active = stages[0]
  for (const s of stages) {
    if (count >= s.at) active = s
  }
  return active
}

/**
 * Index of the rolling word for a given count.
 *
 * The words divide the count evenly and the last one holds through 100, so the
 * phrase the visitor is left reading is the one the band settles on rather than
 * a word cut off mid-roll.
 */
export function wordIndexAt(count: number, wordCount: number): number {
  if (wordCount <= 0) return 0
  const n = Number.isNaN(count) ? 0 : Math.min(100, Math.max(0, count))
  return Math.min(wordCount - 1, Math.floor((n / 100) * wordCount))
}
