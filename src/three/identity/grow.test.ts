import { describe, it, expect } from 'vitest'
import { scoreFrame } from './portrait'

const makeData = (
  w: number,
  h: number,
  fn: (x: number, y: number) => readonly [number, number, number],
) => {
  const d = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const [r, g, b] = fn(x, y)
      d[i] = r
      d[i + 1] = g
      d[i + 2] = b
      d[i + 3] = 255
    }
  }
  return d
}

const SKIN = [169, 105, 73] as const
const HAIR = [6, 6, 4] as const

describe('scoreFrame', () => {
  it('returns one score and one luminance per pixel', () => {
    const { scores, lums } = scoreFrame(makeData(5, 3, () => SKIN))
    expect(scores).toHaveLength(15)
    expect(lums).toHaveLength(15)
  })

  it('reports luminance independently of subject membership', () => {
    // Hair scores zero on the per-pixel test but still has a luminance, which
    // is what the renderers use for shading once segmentation has placed it.
    const { scores, lums } = scoreFrame(makeData(2, 1, (x) => (x === 0 ? HAIR : SKIN)))
    expect(scores[0]).toBe(0)
    expect(lums[0]).toBeGreaterThan(0)
  })

  it('tracks luminance monotonically with brightness', () => {
    const { lums } = scoreFrame(
      makeData(3, 1, (x) => [60 + x * 80, 40 + x * 60, 30 + x * 40] as const),
    )
    expect(lums[1]).toBeGreaterThan(lums[0])
    expect(lums[2]).toBeGreaterThan(lums[1])
  })

  it('emits no NaN', () => {
    const { scores, lums } = scoreFrame(makeData(4, 4, () => SKIN))
    for (const v of scores) expect(Number.isNaN(v)).toBe(false)
    for (const v of lums) expect(Number.isNaN(v)).toBe(false)
  })

  it('handles an empty frame', () => {
    const { scores, lums } = scoreFrame(new Uint8ClampedArray(0))
    expect(scores).toHaveLength(0)
    expect(lums).toHaveLength(0)
  })
})
