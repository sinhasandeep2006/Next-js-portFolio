import { describe, it, expect } from 'vitest'
import { loaderCount, formatCount, MIN_DURATION_MS } from './progress'

describe('loaderCount', () => {
  it('starts at zero', () => {
    expect(loaderCount(0, 0)).toBe(0)
  })

  it('reaches exactly 100 when time and assets are both complete', () => {
    expect(loaderCount(MIN_DURATION_MS, 1)).toBe(100)
  })

  it('never reports 100 while assets are still loading, however long it waits', () => {
    expect(loaderCount(999_999, 0.99)).toBeLessThan(100)
  })

  it('never reports 100 before the minimum duration, however fast assets load', () => {
    expect(loaderCount(10, 1)).toBeLessThan(100)
  })

  it('advances monotonically as time passes', () => {
    let prev = -1
    for (let t = 0; t <= MIN_DURATION_MS; t += 25) {
      const n = loaderCount(t, 1)
      expect(n).toBeGreaterThanOrEqual(prev)
      prev = n
    }
  })

  it('advances monotonically as assets resolve', () => {
    let prev = -1
    for (let a = 0; a <= 1; a += 0.02) {
      const n = loaderCount(MIN_DURATION_MS, a)
      expect(n).toBeGreaterThanOrEqual(prev)
      prev = n
    }
  })

  it('is bounded to 0..100 for any input', () => {
    for (const [t, a] of [[-5, -1], [0, 0], [1e9, 5], [NaN, NaN]] as const) {
      const n = loaderCount(t as number, a as number)
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThanOrEqual(100)
    }
  })

  it('treats a NaN asset ratio as no progress rather than propagating it', () => {
    expect(loaderCount(MIN_DURATION_MS, NaN)).toBe(0)
  })

  it('decelerates rather than counting linearly', () => {
    const half = loaderCount(MIN_DURATION_MS / 2, 1)
    // Ease-out means the halfway point is already past 50.
    expect(half).toBeGreaterThan(50)
  })
})

describe('formatCount', () => {
  it('pads single digits to two', () => {
    expect(formatCount(0)).toBe('00')
    expect(formatCount(7)).toBe('07')
  })

  it('leaves two digits alone', () => {
    expect(formatCount(42)).toBe('42')
  })

  it('shows three digits only at completion', () => {
    expect(formatCount(99)).toBe('99')
    expect(formatCount(100)).toBe('100')
  })

  it('keeps a stable width below 100 so the layout never jitters', () => {
    for (let n = 0; n < 100; n++) expect(formatCount(n)).toHaveLength(2)
  })
})
