import { describe, it, expect } from 'vitest'
import {
  ASCII_RAMP,
  charForScore,
  buildAsciiGrid,
  trimGrid,
  decodeFrame,
} from './ascii'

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

describe('charForScore', () => {
  it('renders nothing for an empty score', () => {
    expect(charForScore(0)).toBe(' ')
    expect(charForScore(-1)).toBe(' ')
  })

  it('renders the densest glyph at full score', () => {
    expect(charForScore(1)).toBe(ASCII_RAMP[ASCII_RAMP.length - 1])
  })

  it('increases in density with score', () => {
    const a = ASCII_RAMP.indexOf(charForScore(0.2))
    const b = ASCII_RAMP.indexOf(charForScore(0.8))
    expect(b).toBeGreaterThan(a)
  })

  it('never returns undefined for any score in range', () => {
    for (let s = 0; s <= 1; s += 0.01) expect(charForScore(s)).toBeTruthy()
  })

  it('treats NaN as empty rather than rendering a stray glyph', () => {
    expect(charForScore(NaN)).toBe(' ')
  })
})

describe('buildAsciiGrid', () => {
  const WALL = [52, 51, 48] as const

  /**
   * A subject enclosed by wall, never touching the frame border.
   *
   * Enclosure is the contract the segmentation relies on: the background is
   * whatever the border can reach, so a fixture whose subject runs to the edge
   * is a background by definition.
   */
  const enclose = (
    w: number,
    h: number,
    inside: (x: number, y: number) => readonly [number, number, number],
  ) =>
    makeData(w, h, (x, y) =>
      x > 2 && x < w - 3 && y > 2 && y < h - 3 ? inside(x, y) : WALL,
    )

  const data = enclose(16, 16, () => [180, 130, 100])
  const inner = (rows: string[]) =>
    rows.slice(3, -3).map((r) => r.slice(3, -3))

  it('returns one string per row', () => {
    expect(buildAsciiGrid(data, 16, 16)).toHaveLength(16)
  })

  it('returns rows of the requested width', () => {
    for (const r of buildAsciiGrid(data, 16, 16)) expect(r).toHaveLength(16)
  })

  it('draws the enclosed subject and leaves the surrounding wall blank', () => {
    const rows = buildAsciiGrid(data, 16, 16)
    expect(rows[0].trim()).toBe('')
    expect(inner(rows).join('').trim().length).toBeGreaterThan(0)
  })

  it('renders an all-backdrop image as entirely blank', () => {
    const wall = makeData(12, 12, () => WALL)
    expect(buildAsciiGrid(wall, 12, 12).join('').trim()).toBe('')
  })

  it('is deterministic', () => {
    expect(buildAsciiGrid(data, 16, 16)).toEqual(buildAsciiGrid(data, 16, 16))
  })

  it('shades by brightness, not by subject membership', () => {
    // Two skin tones of identical warmth but very different luminance. If the
    // character came from the mask they would render the same, and every face
    // would be a flat silhouette with no modelling.
    const split = enclose(16, 16, (_x, y) =>
      y < 8 ? [90, 56, 39] : [220, 137, 96],
    )
    const rows = inner(buildAsciiGrid(split, 16, 16))
    const density = (ch: string) => ASCII_RAMP.indexOf(ch)
    expect(density(rows.at(-1)![0])).toBeGreaterThan(density(rows[0][0]))
  })

  it('renders the lit side of a face denser than the shadowed side', () => {
    const ramp = enclose(20, 12, (x) => {
      const t = (x - 3) / 13
      return [
        Math.round(70 + t * 150),
        Math.round(44 + t * 94),
        Math.round(30 + t * 66),
      ]
    })
    const row = inner(buildAsciiGrid(ramp, 20, 12))[2]
    expect(ASCII_RAMP.indexOf(row.at(-1)!)).toBeGreaterThan(ASCII_RAMP.indexOf(row[0]))
  })

  it('never punches holes through the figure at its darkest', () => {
    // Far enough from the wall that the flood cannot connect to it: [60,38,28]
    // sits 633 units away, inside the fill's 676 tolerance, so it would legitimately
    // read as background rather than as shadowed subject.
    const mixed = enclose(16, 16, (_x, y) => (y < 8 ? [40, 22, 14] : [230, 150, 110]))
    // Every subject cell must carry a glyph, however dark it is.
    for (const row of inner(buildAsciiGrid(mixed, 16, 16))) {
      expect(row.trim().length).toBe(row.length)
    }
  })
})

describe('trimGrid', () => {
  it('removes blank rows above and below', () => {
    expect(trimGrid(['    ', ' ## ', '    '])).toEqual(['##'])
  })

  it('removes blank columns left and right', () => {
    expect(trimGrid(['  ##  ', '  ##  '])).toEqual(['##', '##'])
  })

  it('keeps rows rectangular after trimming', () => {
    const out = trimGrid(['  #   ', '  ### '])
    expect(new Set(out.map((r) => r.length)).size).toBe(1)
  })

  it('returns empty for an entirely blank grid', () => {
    expect(trimGrid(['   ', '   '])).toEqual([])
  })

  it('leaves an already-tight grid unchanged', () => {
    expect(trimGrid(['##', '##'])).toEqual(['##', '##'])
  })
})

describe('decodeFrame', () => {
  const rows = ['####', '####', '####', '####']

  it('returns the finished grid at full progress', () => {
    expect(decodeFrame(rows, 1, 0)).toEqual(rows)
  })

  it('reveals nothing of the final grid at zero progress', () => {
    const f = decodeFrame(rows, 0, 0)
    expect(f.join('')).not.toBe(rows.join(''))
  })

  it('preserves grid dimensions at every stage', () => {
    for (const p of [0, 0.25, 0.5, 0.75, 1]) {
      const f = decodeFrame(rows, p, 3)
      expect(f).toHaveLength(rows.length)
      for (const r of f) expect(r).toHaveLength(rows[0].length)
    }
  })

  it('reveals more of the final grid as progress rises', () => {
    const settled = (p: number) =>
      decodeFrame(rows, p, 0)
        .join('')
        .split('')
        .filter((c) => c === '#').length
    expect(settled(0.9)).toBeGreaterThan(settled(0.3))
  })

  it('never fills a blank cell, so the silhouette holds throughout', () => {
    const withGaps = ['# #', ' # ']
    for (const p of [0, 0.3, 0.6, 1]) {
      const f = decodeFrame(withGaps, p, 1)
      expect(f[0][1]).toBe(' ')
      expect(f[1][0]).toBe(' ')
      expect(f[1][2]).toBe(' ')
    }
  })

  it('resolves top-left before bottom-right', () => {
    const f = decodeFrame(rows, 0.35, 0)
    expect(f[0][0]).toBe('#')
    expect(f[3][3]).not.toBe('#')
  })

  it('handles an empty grid without throwing', () => {
    expect(decodeFrame([], 0.5, 0)).toEqual([])
  })

  it('treats NaN progress as the start rather than throwing', () => {
    expect(() => decodeFrame(rows, NaN, 0)).not.toThrow()
  })
})
