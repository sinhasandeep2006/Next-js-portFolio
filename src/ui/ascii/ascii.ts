import { growIntoDark, scoreFrame } from '@/three/identity/portrait'

/**
 * Photograph → ASCII character grid.
 *
 * Density ramp, darkest to lightest. A space means "no subject here", so the
 * portrait reads as a figure on empty ground rather than a filled rectangle.
 */
export const ASCII_RAMP = ' .:-=+*#%@' as const

/** Monospace cells are roughly twice as tall as they are wide. */
export const CELL_ASPECT = 0.5

/** Glyphs the decode animation scrambles through before settling. */
export const SCRAMBLE = '01#%&*+=-:.' as const

/** Maps a 0…1 score to a ramp character. */
export function charForScore(score: number): string {
  if (Number.isNaN(score) || score <= 0) return ' '
  const i = Math.min(ASCII_RAMP.length - 1, Math.floor(score * ASCII_RAMP.length))
  return ASCII_RAMP[i]
}

/**
 * Builds a character grid from RGBA pixel data.
 *
 * Subject membership is the same test the particle portrait uses, so the two
 * renderings of the photograph always agree on where the person is. Within the
 * subject, luminance drives which character is chosen, so the face still models
 * in light and shade.
 */
export function buildAsciiGrid(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): string[] {
  // Two separate questions, answered by two different signals.
  //
  //   WHERE is the subject   -> the mask (warmth, brightness, grown into dark)
  //   WHICH character to use -> the pixel's own luminance
  //
  // Driving the character from the mask instead renders a flat silhouette with
  // no eye sockets, no lit cheekbone and no shadow under the jaw — a person
  // shaped blob rather than a face. Luminance is what models the form.
  const { scores, lums } = scoreFrame(data)
  const mask = growIntoDark(scores, lums, width, height)

  // Stretch contrast across the subject only. The background would otherwise
  // set the range and flatten the face into the middle of the ramp.
  let lo = Infinity
  let hi = -Infinity
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] <= 0) continue
    if (lums[i] < lo) lo = lums[i]
    if (lums[i] > hi) hi = lums[i]
  }
  const span = hi > lo ? hi - lo : 1

  const rows: string[] = []
  for (let y = 0; y < height; y++) {
    let line = ''
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      if (mask[i] <= 0) {
        line += ' '
        continue
      }
      const shade = Math.min(1, Math.max(0, (lums[i] - lo) / span))
      // Floored so the darkest subject pixels still register as material
      // rather than punching holes through the figure.
      line += charForScore(0.12 + shade * 0.88)
    }
    rows.push(line)
  }
  return rows
}

/** Trims rows and columns that are entirely blank, so the figure is centred. */
export function trimGrid(rows: string[]): string[] {
  const isBlank = (s: string) => s.trim().length === 0
  let top = 0
  let bottom = rows.length - 1
  while (top < rows.length && isBlank(rows[top])) top++
  while (bottom > top && isBlank(rows[bottom])) bottom--
  const sliced = rows.slice(top, bottom + 1)
  if (sliced.length === 0) return []

  let left = Infinity
  let right = -1
  for (const r of sliced) {
    const l = r.search(/\S/)
    if (l >= 0 && l < left) left = l
    const rr = r.trimEnd().length - 1
    if (rr > right) right = rr
  }
  if (right < 0) return []
  return sliced.map((r) => r.slice(left, right + 1).padEnd(right - left + 1, ' '))
}

/**
 * One frame of the decode animation.
 *
 * `progress` sweeps 0→1. A cell resolves once the sweep passes its own
 * threshold; before that it shows a scramble glyph. The threshold is derived
 * from the cell's position, not randomised per frame, so the reveal travels as
 * a wave rather than flickering everywhere at once.
 */
export function decodeFrame(
  rows: string[],
  progress: number,
  tick: number,
): string[] {
  const p = Number.isNaN(progress) ? 0 : Math.min(1, Math.max(0, progress))
  if (p >= 1) return rows
  const height = rows.length
  if (height === 0) return rows

  return rows.map((row, y) => {
    let out = ''
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]
      if (ch === ' ') {
        out += ' '
        continue
      }
      // Diagonal sweep: cells resolve top-left first.
      const threshold = (y / height) * 0.55 + (x / Math.max(row.length, 1)) * 0.45
      if (p >= threshold) {
        out += ch
      } else if (p >= threshold - 0.16) {
        // Just ahead of the wave: scramble, so the edge reads as decoding.
        out += SCRAMBLE[(x * 7 + y * 13 + tick) % SCRAMBLE.length]
      } else {
        out += ' '
      }
    }
    return out
  })
}
