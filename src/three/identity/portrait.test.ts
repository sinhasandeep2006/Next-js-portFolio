import { describe, it, expect } from 'vitest'
import { pixelScore, samplePoints, pointsToBuffer } from './portrait'

/**
 * Colours measured from the source photograph. These are the real values the
 * mask has to separate, so the thresholds are tested against reality rather
 * than against invented samples.
 */
const SAMPLE = {
  cheek: [169, 105, 73],
  forehead: [121, 63, 41],
  neck: [134, 92, 70],
  beard: [50, 37, 33],
  shirtCentre: [209, 227, 227],
  shirtLeft: [183, 202, 201],
  wallTopLeft: [53, 52, 48],
  wallLeftMid: [41, 40, 38],
  wallRightTop: [22, 21, 19],
  darkSurround: [5, 5, 5],
} as const

const score = (c: readonly [number, number, number]) => pixelScore(c[0], c[1], c[2])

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

describe('pixelScore against the real photograph', () => {
  it('accepts lit skin strongly', () => {
    expect(score(SAMPLE.cheek)).toBeGreaterThan(0.4)
  })

  it('accepts shadowed skin', () => {
    expect(score(SAMPLE.forehead)).toBeGreaterThan(0.2)
    expect(score(SAMPLE.neck)).toBeGreaterThan(0.2)
  })

  it('accepts the beard, which sits just above the warmth floor', () => {
    expect(score(SAMPLE.beard)).toBeGreaterThan(0)
  })

  it('accepts the shirt, which carries no warmth at all', () => {
    expect(score(SAMPLE.shirtCentre)).toBeGreaterThan(0.5)
    expect(score(SAMPLE.shirtLeft)).toBeGreaterThan(0.3)
  })

  it('rejects the wall at every brightness it appears at', () => {
    expect(score(SAMPLE.wallTopLeft)).toBe(0)
    expect(score(SAMPLE.wallLeftMid)).toBe(0)
    expect(score(SAMPLE.wallRightTop)).toBe(0)
  })

  it('rejects the unlit surround', () => {
    expect(score(SAMPLE.darkSurround)).toBe(0)
  })

  it('separates the shirt from the wall, the brightness call the mask rests on', () => {
    expect(score(SAMPLE.shirtLeft)).toBeGreaterThan(score(SAMPLE.wallTopLeft))
  })

  it('separates the beard from the wall, the warmth call the mask rests on', () => {
    expect(score(SAMPLE.beard)).toBeGreaterThan(score(SAMPLE.wallTopLeft))
  })

  it('ranks lit skin above shadowed skin', () => {
    expect(score(SAMPLE.cheek)).toBeGreaterThan(score(SAMPLE.forehead))
  })

  it('never returns NaN or a negative score', () => {
    for (const c of Object.values(SAMPLE)) {
      const s = score(c as readonly [number, number, number])
      expect(Number.isNaN(s)).toBe(false)
      expect(s).toBeGreaterThanOrEqual(0)
    }
  })

  it('is bounded at or below 1', () => {
    expect(pixelScore(255, 255, 255)).toBeLessThanOrEqual(1)
    expect(pixelScore(255, 0, 0)).toBeLessThanOrEqual(1)
  })
})

describe('samplePoints', () => {
  /**
   * A subject enclosed by wall. Enclosure is the segmentation's contract: the
   * background is whatever the frame border can reach, so a subject running to
   * the edge is background by definition.
   */
  const enclose = (
    w: number,
    h: number,
    inside: (x: number, y: number) => readonly [number, number, number],
  ) =>
    makeData(w, h, (x, y) =>
      x > 3 && x < w - 4 && y > 3 && y < h - 4
        ? inside(x, y)
        : SAMPLE.wallTopLeft,
    )

  const data = enclose(40, 40, () => SAMPLE.cheek)

  it('returns the requested number of points', () => {
    expect(samplePoints(data, 40, 40, 200)).toHaveLength(200)
  })

  it('draws points only from inside the enclosed figure', () => {
    for (const p of samplePoints(data, 40, 40, 200)) {
      // The enclosed band begins exactly at 0.4, so the bound is inclusive.
      expect(Math.abs(p.x)).toBeLessThanOrEqual(0.4)
      expect(Math.abs(p.y)).toBeLessThanOrEqual(0.4)
    }
  })

  it('is deterministic for a given seed', () => {
    expect(samplePoints(data, 40, 40, 50, 3)).toEqual(samplePoints(data, 40, 40, 50, 3))
  })

  it('differs between seeds', () => {
    expect(samplePoints(data, 40, 40, 80, 1)).not.toEqual(
      samplePoints(data, 40, 40, 80, 2),
    )
  })

  it('returns normalised coordinates within bounds', () => {
    for (const p of samplePoints(data, 40, 40, 100)) {
      expect(Math.abs(p.x)).toBeLessThanOrEqual(0.5)
      expect(Math.abs(p.y)).toBeLessThanOrEqual(0.5)
    }
  })

  it('returns nothing when the frame is entirely background', () => {
    const wall = makeData(20, 20, () => SAMPLE.wallTopLeft)
    expect(samplePoints(wall, 20, 20, 100)).toEqual([])
  })

  it('puts y up, so the upper half of the figure maps to positive y', () => {
    const topOnly = makeData(24, 24, (x, y) =>
      x > 3 && x < 20 && y > 3 && y < 9 ? SAMPLE.cheek : SAMPLE.wallTopLeft,
    )
    for (const p of samplePoints(topOnly, 24, 24, 40)) expect(p.y).toBeGreaterThan(0)
  })

  it('samples both skin and shirt, so the figure is a bust not a floating face', () => {
    const split = enclose(24, 24, (_x, y) =>
      y < 12 ? SAMPLE.cheek : SAMPLE.shirtCentre,
    )
    const pts = samplePoints(split, 24, 24, 400)
    expect(pts.some((p) => p.y > 0)).toBe(true)
    expect(pts.some((p) => p.y < 0)).toBe(true)
  })

  it('keeps hair, which no luminance threshold could separate from the corners', () => {
    const withHair = enclose(24, 24, (_x, y) =>
      y < 10 ? ([6, 6, 4] as const) : SAMPLE.cheek,
    )
    const pts = samplePoints(withHair, 24, 24, 400)
    expect(pts.some((p) => p.y > 0.15)).toBe(true)
  })
})

describe('pointsToBuffer', () => {
  const pts = [
    { x: -0.5, y: 0.5, weight: 1 },
    { x: 0.5, y: -0.5, weight: 0 },
  ]

  it('produces xyz triples', () => {
    expect(pointsToBuffer(pts, 10).length).toBe(30)
  })

  it('centres and scales the cloud to the target height', () => {
    const b = pointsToBuffer(pts, 2)
    expect(b[1]).toBeCloseTo(4.3, 5)
  })

  it('recycles points when asked for more particles than samples', () => {
    const b = pointsToBuffer(pts, 6)
    expect(b[0]).toBeCloseTo(b[6], 5)
  })

  it('returns a zeroed buffer for no points rather than throwing', () => {
    const b = pointsToBuffer([], 4)
    expect(b.length).toBe(12)
    expect([...b].every((v) => v === 0)).toBe(true)
  })

  it('emits no NaN', () => {
    for (const v of pointsToBuffer(pts, 20)) expect(Number.isNaN(v)).toBe(false)
  })

  it('ignores a stray point when fitting, so the subject stays centred', () => {
    const cluster = Array.from({ length: 200 }, (_, i) => ({
      x: -0.01 + (i % 10) * 0.002,
      y: -0.01 + Math.floor(i / 10) * 0.001,
      weight: 1,
    }))
    const withStray = pointsToBuffer([...cluster, { x: 0.5, y: 0.5, weight: 1 }], 50)
    const without = pointsToBuffer(cluster, 50)
    expect(Math.abs(withStray[0] - without[0])).toBeLessThan(1.5)
  })
})
