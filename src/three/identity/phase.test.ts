import { describe, it, expect } from 'vitest'
import { blendFor, fieldOpacity, FIELD_MAX_OPACITY, LEGS } from './phase'

describe('blendFor', () => {
  it('sits on scattered before anything has scrolled', () => {
    expect(blendFor({})).toEqual({ from: 'scattered', to: 'scattered', mix: 0 })
  })

  it('blends scattered toward lattice through act 02', () => {
    const b = blendFor({ '02-initialization': 0.5 })
    expect(b.from).toBe('scattered')
    expect(b.to).toBe('lattice')
    expect(b.mix).toBeCloseTo(0.5, 5)
  })

  it('blends lattice toward portrait through act 04', () => {
    const b = blendFor({ '02-initialization': 1, '03-data': 1, '04-portrait': 0.25 })
    expect(b.from).toBe('lattice')
    expect(b.to).toBe('portrait')
    expect(b.mix).toBeCloseTo(0.25, 5)
  })

  it('blends portrait toward shatter through act 05', () => {
    const b = blendFor({
      '02-initialization': 1, '03-data': 1, '04-portrait': 1, '05-shatter': 0.6,
    })
    expect(b.from).toBe('portrait')
    expect(b.to).toBe('shatter')
    expect(b.mix).toBeCloseTo(0.6, 5)
  })

  it('resolves to the project plane by the end of act 07', () => {
    const b = blendFor({
      '02-initialization': 1, '03-data': 1, '04-portrait': 1, '05-shatter': 1, '07-projects': 1,
    })
    expect(b.to).toBe('project')
    expect(b.mix).toBe(1)
  })

  it('never produces a mix outside 0..1', () => {
    for (const p of [-5, 0, 0.5, 1, 99]) {
      const b = blendFor({ '04-portrait': p })
      expect(b.mix).toBeGreaterThanOrEqual(0)
      expect(b.mix).toBeLessThanOrEqual(1)
    }
  })

  it('chains every leg end-to-end without a gap', () => {
    for (let i = 1; i < LEGS.length; i++) {
      expect(LEGS[i].from).toBe(LEGS[i - 1].to)
    }
  })

  it('drives every leg from a distinct act', () => {
    expect(new Set(LEGS.map(l => l.act)).size).toBe(LEGS.length)
  })
})

describe('leg gating', () => {
  // Act ranges overlap by one viewport, so a later act reports progress while
  // an earlier one is still running. The chain must not skip ahead.
  it('does not start the shatter while the portrait is still assembling', () => {
    const b = blendFor({
      '02-initialization': 1, '03-data': 1,
      '04-portrait': 0.89,
      '05-shatter': 0.2,
    })
    expect(b.to).toBe('portrait')
    expect(b.mix).toBeCloseTo(0.89, 5)
  })

  it('shows the portrait whole at the moment its act completes', () => {
    const b = blendFor({
      '02-initialization': 1, '03-data': 1, '04-portrait': 1, '05-shatter': 0,
    })
    expect(b.to).toBe('portrait')
    expect(b.mix).toBe(1)
  })

  it('advances to the shatter only once the portrait leg has completed', () => {
    const b = blendFor({
      '02-initialization': 1, '03-data': 1, '04-portrait': 1, '05-shatter': 0.3,
    })
    expect(b.to).toBe('shatter')
  })

  it('ignores a far-ahead act that has somehow reported progress', () => {
    const b = blendFor({ '02-initialization': 0.5, '07-projects': 0.9 })
    expect(b.to).toBe('lattice')
  })
})

describe('fieldOpacity', () => {
  it('is invisible before the thread begins', () => {
    expect(fieldOpacity({})).toBe(0)
  })

  it('reaches its ceiling once the thread is under way', () => {
    expect(fieldOpacity({ '02-initialization': 1 })).toBe(FIELD_MAX_OPACITY)
  })

  it('never exceeds the ceiling', () => {
    for (const act of LEGS.map((l) => l.act)) {
      expect(fieldOpacity({ [act]: 1 })).toBeLessThanOrEqual(FIELD_MAX_OPACITY)
    }
  })

  it('retires to nothing once the narrative proper has begun', () => {
    // Everything downstream — architecture, database, deploy, contact — must
    // be read on clean ground.
    expect(
      fieldOpacity({
        '02-initialization': 1,
        '03-data': 1,
        '04-portrait': 1,
        '05-shatter': 1,
        '06-experience': 1,
      }),
    ).toBe(0)
  })

  it('fades rather than cutting out', () => {
    const mid = fieldOpacity({ '02-initialization': 1, '06-experience': 0.2 })
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(FIELD_MAX_OPACITY)
  })
})
