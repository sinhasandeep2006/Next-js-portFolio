export type ActRange = { top: number; height: number }

export function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0
  return n < 0 ? 0 : n > 1 ? 1 : n
}

/**
 * Normalised 0→1 position of an act within its in-play span.
 *
 * The span starts when the act's top edge reaches the viewport bottom and ends
 * when its bottom edge leaves the viewport top, so an act is "in play" for
 * exactly (height + viewportH) pixels of scroll.
 */
export function actProgress(
  scrollY: number,
  range: ActRange,
  viewportH: number,
): number {
  const start = range.top - viewportH
  const span = range.height + viewportH
  if (span <= 0) return 0
  return clamp01((scrollY - start) / span)
}

/** The active segment for a given progress, given ascending `from` thresholds. */
export function segmentAt(
  progress: number,
  segments: readonly { id: string; from: number }[],
): string {
  let active = segments[0].id
  for (const s of segments) {
    if (progress >= s.from) active = s.id
  }
  return active
}

/**
 * Remaps a 0…1 act progress onto a sub-window of that act.
 *
 * Acts run for multiple viewport heights and stage several beats inside that
 * span, so nearly every act needs to ask "how far through *my* slice are we".
 * Returns 0 before `start`, 1 after `end`, and eases in between.
 */
export function reveal(p: number, start: number, end: number): number {
  if (end <= start) return p >= end ? 1 : 0
  return clamp01((clamp01(p) - start) / (end - start))
}

/**
 * Opacity for an act's content across the act's whole range.
 *
 * Acts are sticky panels stacked one after another, so without a tail fade the
 * outgoing act is still at full strength at the instant the next one slides
 * over it — the handover reads as a cut, and for a moment two acts are legible
 * at once. Fading out before the boundary is what makes the sequence read as
 * one continuous piece.
 *
 * `inAt` is the act progress at which the act's title has cleared; the fade-in
 * is timed to overlap it slightly so the two cross rather than queue.
 */
export function contentOpacity(p: number, inAt: number, outAt = 0.86): number {
  return reveal(p, inAt * 0.8, inAt) * tailFade(p, outAt)
}

/**
 * The closing half of `contentOpacity`, for acts whose entrance is bespoke.
 *
 * The default is shared deliberately: every act has to start fading at the same
 * point in its own range, or the handovers land at different moments and the
 * rhythm of the page comes apart.
 */
export function tailFade(p: number, outAt = 0.86): number {
  return 1 - reveal(p, outAt, 1)
}
