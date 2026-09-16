import { describe, it, expect } from 'vitest'
import { buildBuffer, NODE_EVERY, PARTICLE_COUNT, PHASES } from './buffers'

const COUNT = 500
const spread = (b: Float32Array) => {
  let max = 0
  for (const v of b) max = Math.max(max, Math.abs(v))
  return max
}

describe('particle buffers', () => {
  it('declares the desktop and mobile budgets', () => {
    expect(PARTICLE_COUNT.desktop).toBe(18000)
    expect(PARTICLE_COUNT.mobile).toBe(4500)
  })

  it('names the five phases of the identity chain', () => {
    expect(PHASES).toEqual(['scattered', 'lattice', 'portrait', 'shatter', 'project'])
  })

  it('produces xyz triples for every phase', () => {
    for (const phase of PHASES) {
      expect(buildBuffer(phase, COUNT).length).toBe(COUNT * 3)
    }
  })

  it('is deterministic for a given seed', () => {
    expect(Array.from(buildBuffer('scattered', COUNT, 42)))
      .toEqual(Array.from(buildBuffer('scattered', COUNT, 42)))
  })

  it('differs between seeds', () => {
    expect(Array.from(buildBuffer('scattered', COUNT, 1)))
      .not.toEqual(Array.from(buildBuffer('scattered', COUNT, 2)))
  })

  it('emits no NaN for any phase', () => {
    for (const phase of PHASES) {
      for (const v of buildBuffer(phase, COUNT)) expect(Number.isNaN(v)).toBe(false)
    }
  })

  it('keeps every phase inside the camera frustum bounds', () => {
    for (const phase of PHASES) {
      expect(spread(buildBuffer(phase, COUNT))).toBeLessThanOrEqual(30)
    }
  })

  it('makes the project phase a flat plane, since it becomes the project face', () => {
    const buf = buildBuffer('project', COUNT)
    for (let i = 2; i < buf.length; i += 3) expect(Math.abs(buf[i])).toBeLessThan(0.5)
  })

  it('spreads the shatter phase wider than the portrait it comes from', () => {
    expect(spread(buildBuffer('shatter', COUNT)))
      .toBeGreaterThan(spread(buildBuffer('portrait', COUNT)))
  })

  it('draws the S monogram above and below the origin, inside the frame', () => {
    const buf = buildBuffer('portrait', COUNT)
    const ys: number[] = []
    for (let i = 1; i < buf.length; i += 3) ys.push(buf[i])
    expect(Math.max(...ys)).toBeGreaterThan(3)
    expect(Math.min(...ys)).toBeLessThan(-3)
    // Visible half-height at z=18, fov 42 is about 6.9.
    expect(spread(buf)).toBeLessThan(6.9)
  })

  it('places node particles on the letter, not the scaffold', () => {
    const buf = buildBuffer('portrait', COUNT)
    for (let i = 0; i < COUNT; i += NODE_EVERY) {
      expect(Math.abs(buf[i * 3 + 1])).toBeLessThan(4.6)
    }
  })

  it('handles a count of zero without throwing', () => {
    expect(buildBuffer('lattice', 0).length).toBe(0)
  })

  it('handles a count of one without dividing by zero', () => {
    const b = buildBuffer('lattice', 1)
    expect(b.length).toBe(3)
    for (const v of b) expect(Number.isNaN(v)).toBe(false)
  })
})
