/**
 * The bombardment.
 *
 * A uniform lerp makes every particle leave at the same moment and the same
 * speed, which reads as the whole figure being scaled up rather than blown
 * apart. Two things fix that:
 *
 *   stagger      each particle has its own departure moment, so the figure
 *                comes apart in waves instead of all at once
 *   acceleration each particle eases IN rather than out, so it lingers, then
 *                tears away — the shape of an impact, not a drift
 */

/** Deterministic PRNG, so a given particle always bursts the same way. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The latest a particle may start moving. Beyond this it could never finish. */
export const MAX_DELAY = 0.55

/**
 * Per-particle departure moments.
 *
 * Biased toward the low end so most of the figure goes early and a minority
 * trail behind — an even spread reads as a dissolve, not a burst.
 */
export function buildDelays(count: number, seed = 23): Float32Array {
  const rand = mulberry32(seed)
  const out = new Float32Array(count)
  for (let i = 0; i < count; i++) out[i] = Math.pow(rand(), 1.7) * MAX_DELAY
  return out
}

/** Per-particle speed multipliers, so the debris field has depth. */
export function buildSpeeds(count: number, seed = 91): Float32Array {
  const rand = mulberry32(seed)
  const out = new Float32Array(count)
  for (let i = 0; i < count; i++) out[i] = 0.7 + rand() * 0.9
  return out
}

/**
 * A single particle's burst progress.
 *
 * Returns 0 until its delay has passed, then accelerates to 1. Values are
 * clamped, so a particle can neither start early nor overshoot its target.
 */
export function burstProgress(globalProgress: number, delay: number): number {
  const g = Number.isNaN(globalProgress) ? 0 : Math.min(1, Math.max(0, globalProgress))
  const d = Number.isNaN(delay) ? 0 : Math.min(MAX_DELAY, Math.max(0, delay))
  if (g <= d) return 0
  const local = (g - d) / (1 - d)
  // Cubic ease-in: slow release, then a tear-away.
  return Math.min(1, local * local * local)
}

/**
 * How far past its target a particle throws before settling.
 *
 * Peaks mid-burst and returns to zero, so the debris overshoots and recoils
 * rather than arriving and stopping dead.
 */
export function overshoot(progress: number, speed: number): number {
  const p = Number.isNaN(progress) ? 0 : Math.min(1, Math.max(0, progress))
  const s = Number.isNaN(speed) ? 1 : speed
  return Math.sin(p * Math.PI) * 0.22 * s
}
