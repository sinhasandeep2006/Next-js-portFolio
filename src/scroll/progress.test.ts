import { describe, it, expect } from 'vitest'
import { clamp01, actProgress, segmentAt, reveal, contentOpacity } from './progress'

const VH = 1000

describe('clamp01', () => {
  it('passes through values in range', () => {
    expect(clamp01(0.5)).toBe(0.5)
  })

  it('clamps below zero and above one', () => {
    expect(clamp01(-2)).toBe(0)
    expect(clamp01(9)).toBe(1)
  })

  it('treats NaN as zero rather than propagating it into a transform', () => {
    expect(clamp01(NaN)).toBe(0)
  })
})

describe('actProgress', () => {
  const range = { top: 2000, height: 1000 }

  it('is 0 before the act enters the viewport', () => {
    expect(actProgress(0, range, VH)).toBe(0)
    expect(actProgress(999, range, VH)).toBe(0)
  })

  it('is 0 exactly as the top edge touches the viewport bottom', () => {
    expect(actProgress(1000, range, VH)).toBe(0)
  })

  it('is 1 once the bottom edge has left the viewport top', () => {
    expect(actProgress(3000, range, VH)).toBe(1)
    expect(actProgress(9999, range, VH)).toBe(1)
  })

  it('is 0.5 at the midpoint of the in-play span', () => {
    expect(actProgress(2000, range, VH)).toBeCloseTo(0.5, 5)
  })

  it('never returns NaN for a zero-height act', () => {
    expect(actProgress(1500, { top: 2000, height: 0 }, VH)).not.toBeNaN()
  })

  it('never returns NaN for a zero-height viewport (SSR / pre-measure)', () => {
    expect(actProgress(1500, range, 0)).not.toBeNaN()
  })

  it('increases monotonically across the span', () => {
    let prev = -1
    for (let y = 900; y <= 3100; y += 50) {
      const p = actProgress(y, range, VH)
      expect(p).toBeGreaterThanOrEqual(prev)
      prev = p
    }
  })
})

describe('segmentAt', () => {
  // Act 16 carries two chapters; segments let one act advance the indicator
  // partway through itself.
  const segments = [
    { id: 'NOTES', from: 0 },
    { id: 'CONTACT', from: 0.55 },
  ] as const

  it('returns the first segment at the start', () => {
    expect(segmentAt(0, segments)).toBe('NOTES')
  })

  it('returns the first segment just below the threshold', () => {
    expect(segmentAt(0.549, segments)).toBe('NOTES')
  })

  it('switches exactly at the threshold', () => {
    expect(segmentAt(0.55, segments)).toBe('CONTACT')
  })

  it('returns the last segment at the end', () => {
    expect(segmentAt(1, segments)).toBe('CONTACT')
  })

  it('handles a single-segment act', () => {
    expect(segmentAt(0.7, [{ id: 'WORK', from: 0 }])).toBe('WORK')
  })
})

describe('reveal', () => {
  it('is zero before the window and one after it', () => {
    expect(reveal(0.1, 0.3, 0.7)).toBe(0)
    expect(reveal(0.9, 0.3, 0.7)).toBe(1)
  })

  it('runs linearly across the window', () => {
    expect(reveal(0.5, 0.3, 0.7)).toBeCloseTo(0.5)
  })

  it('does not divide by zero on a degenerate window', () => {
    expect(reveal(0.5, 0.5, 0.5)).toBe(1)
    expect(reveal(0.4, 0.5, 0.5)).toBe(0)
  })
})

describe('contentOpacity', () => {
  it('is invisible while the act title still holds the screen', () => {
    expect(contentOpacity(0, 0.3)).toBe(0)
  })

  it('is fully present through the middle of the act', () => {
    expect(contentOpacity(0.5, 0.3)).toBe(1)
  })

  it('fades back out before the act hands over', () => {
    // The whole point: an outgoing act must not still be legible when the
    // next one slides over it.
    expect(contentOpacity(1, 0.3)).toBe(0)
    expect(contentOpacity(0.93, 0.3)).toBeGreaterThan(0)
    expect(contentOpacity(0.93, 0.3)).toBeLessThan(1)
  })

  it('never leaves the 0..1 range', () => {
    for (let p = 0; p <= 1; p += 0.05) {
      const o = contentOpacity(p, 0.3)
      expect(o).toBeGreaterThanOrEqual(0)
      expect(o).toBeLessThanOrEqual(1)
    }
  })
})
