import { describe, it, expect } from 'vitest'
import {
  buildDelays,
  buildSpeeds,
  burstProgress,
  overshoot,
  MAX_DELAY,
} from './burst'

describe('buildDelays', () => {
  it('returns one delay per particle', () => {
    expect(buildDelays(500)).toHaveLength(500)
  })

  it('keeps every delay inside the window a particle can still finish in', () => {
    for (const d of buildDelays(500)) {
      expect(d).toBeGreaterThanOrEqual(0)
      expect(d).toBeLessThanOrEqual(MAX_DELAY)
    }
  })

  it('is deterministic for a given seed', () => {
    expect(Array.from(buildDelays(100, 5))).toEqual(Array.from(buildDelays(100, 5)))
  })

  it('differs between seeds', () => {
    expect(Array.from(buildDelays(100, 1))).not.toEqual(Array.from(buildDelays(100, 2)))
  })

  it('biases toward early departure, so it bursts rather than dissolves', () => {
    const delays = Array.from(buildDelays(2000))
    const early = delays.filter((d) => d < MAX_DELAY / 2).length
    expect(early / delays.length).toBeGreaterThan(0.6)
  })

  it('still staggers: the figure must not leave all at once', () => {
    expect(new Set(buildDelays(200)).size).toBeGreaterThan(100)
  })

  it('handles a count of zero', () => {
    expect(buildDelays(0)).toHaveLength(0)
  })
})

describe('buildSpeeds', () => {
  it('returns one speed per particle', () => {
    expect(buildSpeeds(300)).toHaveLength(300)
  })

  it('keeps speeds positive, so nothing travels inward', () => {
    for (const s of buildSpeeds(300)) expect(s).toBeGreaterThan(0)
  })

  it('varies, so the debris field has depth', () => {
    const speeds = Array.from(buildSpeeds(300))
    expect(Math.max(...speeds) - Math.min(...speeds)).toBeGreaterThan(0.5)
  })

  it('is deterministic for a given seed', () => {
    expect(Array.from(buildSpeeds(50, 7))).toEqual(Array.from(buildSpeeds(50, 7)))
  })
})

describe('burstProgress', () => {
  it('holds a particle still until its delay has passed', () => {
    expect(burstProgress(0.1, 0.3)).toBe(0)
    expect(burstProgress(0.3, 0.3)).toBe(0)
  })

  it('releases it once the delay has passed', () => {
    expect(burstProgress(0.5, 0.3)).toBeGreaterThan(0)
  })

  it('reaches exactly 1 at full progress, whatever the delay', () => {
    for (const d of [0, 0.2, 0.4, MAX_DELAY]) {
      expect(burstProgress(1, d)).toBe(1)
    }
  })

  it('accelerates rather than easing out', () => {
    // Cubic ease-in: the first half of the travel covers far less than half
    // the distance, which is what makes it read as a tear-away.
    expect(burstProgress(0.5, 0)).toBeLessThan(0.25)
  })

  it('advances monotonically', () => {
    let prev = -1
    for (let g = 0; g <= 1; g += 0.01) {
      const p = burstProgress(g, 0.25)
      expect(p).toBeGreaterThanOrEqual(prev)
      prev = p
    }
  })

  it('a late particle always lags an early one', () => {
    for (let g = 0.1; g < 1; g += 0.1) {
      expect(burstProgress(g, 0.5)).toBeLessThanOrEqual(burstProgress(g, 0.1))
    }
  })

  it('stays within 0..1 for out-of-range and NaN inputs', () => {
    for (const [g, d] of [[-2, 0.2], [5, 0.2], [NaN, 0.2], [0.5, NaN], [0.5, 9]]) {
      const p = burstProgress(g as number, d as number)
      expect(p).toBeGreaterThanOrEqual(0)
      expect(p).toBeLessThanOrEqual(1)
    }
  })
})

describe('overshoot', () => {
  it('is zero at both ends, so the burst starts and settles cleanly', () => {
    expect(overshoot(0, 1)).toBeCloseTo(0, 6)
    expect(overshoot(1, 1)).toBeCloseTo(0, 6)
  })

  it('peaks mid-burst', () => {
    expect(overshoot(0.5, 1)).toBeGreaterThan(overshoot(0.2, 1))
    expect(overshoot(0.5, 1)).toBeGreaterThan(overshoot(0.9, 1))
  })

  it('scales with particle speed', () => {
    expect(overshoot(0.5, 1.6)).toBeGreaterThan(overshoot(0.5, 0.7))
  })

  it('never throws the figure implausibly far', () => {
    for (let p = 0; p <= 1; p += 0.05) {
      expect(overshoot(p, 1.6)).toBeLessThan(0.4)
    }
  })

  it('handles NaN without propagating it into a position', () => {
    expect(Number.isNaN(overshoot(NaN, 1))).toBe(false)
    expect(Number.isNaN(overshoot(0.5, NaN))).toBe(false)
  })
})
