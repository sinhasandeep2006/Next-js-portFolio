import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { RAMP, ACCENT, SPECTRUM, ramp, spectrumAt, TIMING, SIZE, TRACK, DISPLAY } from './tokens'

const rgb = (hex: string) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]
const lum = (hex: string) => {
  const [r, g, b] = rgb(hex)
  return r * 0.2126 + g * 0.7152 + b * 0.0722
}

describe('the neutral ramp', () => {
  it('has exactly nine steps', () => {
    expect(RAMP).toHaveLength(9)
  })

  it('runs darkest to lightest', () => {
    expect(RAMP[0]).toBe('#07070E')
    expect(RAMP[8]).toBe('#F4F3FF')
  })

  it('increases monotonically in luminance', () => {
    for (let i = 1; i < RAMP.length; i++) {
      expect(lum(RAMP[i])).toBeGreaterThan(lum(RAMP[i - 1]))
    }
  })

  it('stays near-neutral: hue lives in ACCENT, not the ramp', () => {
    for (const hex of RAMP) {
      const [r, g, b] = rgb(hex)
      // Generous enough for a deliberate cool cast, tight enough that no ramp
      // step could ever read as a colour in its own right.
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThanOrEqual(40)
    }
  })

  it('casts consistently cool, never warm, so it sits under the accents', () => {
    for (const hex of RAMP) {
      const [r, , b] = rgb(hex)
      expect(b).toBeGreaterThanOrEqual(r)
    }
  })

  it('clamps out-of-range steps', () => {
    expect(ramp(-3 as never)).toBe(RAMP[0])
    expect(ramp(99 as never)).toBe(RAMP[8])
  })
})

describe('the accent spectrum', () => {
  it('exposes every accent as a valid hex', () => {
    for (const hex of Object.values(ACCENT)) {
      expect(hex).toMatch(/^#[0-9A-Fa-f]{6}$/)
    }
  })

  it('is genuinely saturated, unlike the ramp', () => {
    for (const hex of SPECTRUM) {
      const [r, g, b] = rgb(hex)
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeGreaterThan(80)
    }
  })

  it('orders the sweep coolest first', () => {
    expect(SPECTRUM[0]).toBe(ACCENT.cyan)
    expect(SPECTRUM.at(-1)).toBe(ACCENT.magenta)
  })
})

describe('spectrumAt', () => {
  it('returns the first colour at 0 and the last at 1', () => {
    expect(spectrumAt(0)).toBe('rgb(34, 211, 238)')
    expect(spectrumAt(1)).toBe('rgb(236, 72, 153)')
  })

  it('returns a parseable rgb() string for any input', () => {
    for (const t of [0, 0.13, 0.5, 0.87, 1]) {
      expect(spectrumAt(t)).toMatch(/^rgb\(\d{1,3}, \d{1,3}, \d{1,3}\)$/)
    }
  })

  it('clamps out-of-range and NaN inputs rather than emitting NaN channels', () => {
    for (const t of [-5, 42, NaN]) {
      expect(spectrumAt(t)).not.toContain('NaN')
    }
  })

  it('varies continuously rather than snapping between stops', () => {
    const mid = spectrumAt(0.5)
    expect(mid).not.toBe(spectrumAt(0.45))
  })

  it('never produces a channel outside 0..255', () => {
    for (let t = 0; t <= 1; t += 0.05) {
      for (const n of spectrumAt(t).match(/\d+/g)!.map(Number)) {
        expect(n).toBeGreaterThanOrEqual(0)
        expect(n).toBeLessThanOrEqual(255)
      }
    }
  })
})

describe('timing', () => {
  it('breathes on a 2.4s cycle', () => {
    expect(TIMING.breathMs).toBe(2400)
  })

  it('caps parallax at six pixels', () => {
    expect(TIMING.parallaxCapPx).toBe(6)
  })
})

describe('CSS agrees with TypeScript', () => {
  // Tailwind 4 declares utilities in CSS, so the palette necessarily exists in
  // two places. These tests are what keep tokens.ts the single source of truth.
  const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')

  it('declares a --color-ramp-N variable matching every step', () => {
    RAMP.forEach((hex, i) => {
      const match = css.match(new RegExp(`--color-ramp-${i}:\\s*([#0-9A-Fa-f]+)`))
      expect(match, `--color-ramp-${i} missing from globals.css`).not.toBeNull()
      expect(match![1].toUpperCase()).toBe(hex.toUpperCase())
    })
  })

  it('declares no ramp variable beyond the nine steps', () => {
    const declared = [...css.matchAll(/--color-ramp-(\d+):/g)].map((m) => Number(m[1]))
    expect(Math.max(...declared)).toBe(8)
  })

  it('declares every accent as a CSS variable with a matching value', () => {
    for (const [name, hex] of Object.entries(ACCENT)) {
      const match = css.match(new RegExp(`--color-accent-${name}:\\s*([#0-9A-Fa-f]+)`))
      expect(match, `--color-accent-${name} missing from globals.css`).not.toBeNull()
      expect(match![1].toUpperCase()).toBe(hex.toUpperCase())
    }
  })

  // The type scale lives in two places for the same reason the palette does:
  // Tailwind 4 declares its utilities in CSS. These keep tokens.ts authoritative.
  const declared = (prefix: string, name: string) =>
    css.match(new RegExp(`--${prefix}-${name}:\\s*([^;]+);`))?.[1].trim()

  it('declares a --text-N variable matching every size step', () => {
    for (const [name, value] of Object.entries(SIZE)) {
      expect(declared('text', name), `--text-${name} missing from globals.css`).toBe(value)
    }
  })

  it('declares a --tracking-N variable matching every tracking role', () => {
    for (const [name, value] of Object.entries(TRACK)) {
      expect(declared('tracking', name), `--tracking-${name} missing from globals.css`).toBe(value)
    }
  })
})

describe('the type scale', () => {
  it('floors every size at 11px, below which mono caps stop being readable', () => {
    for (const [name, value] of Object.entries(SIZE)) {
      if (!value.endsWith('rem')) continue
      expect(parseFloat(value) * 16, `${name} is below the 11px floor`).toBeGreaterThanOrEqual(11)
    }
  })

  it('keeps prose at or above 15px', () => {
    expect(parseFloat(SIZE.body) * 16).toBeGreaterThanOrEqual(15)
  })

  it('tracks display type in and mono labels out', () => {
    expect(parseFloat(TRACK.display)).toBeLessThan(0)
    expect(parseFloat(TRACK.label)).toBeGreaterThan(0.15)
    expect(parseFloat(TRACK.eyebrow)).toBeGreaterThan(parseFloat(TRACK.label))
  })

  it('sets the grotesk line larger than the serif at every display step', () => {
    // League Spartan's caps read optically smaller than DM Serif Display's at
    // the same pixel size; if this inverts, the pairing stops looking like one
    // object and starts looking like two headings.
    for (const [name, step] of Object.entries(DISPLAY)) {
      const nums = (s: string) => s.match(/[\d.]+/g)!.map(Number)
      const [serifMin, , serifMax] = nums(step.serif)
      const [groteskMin, , groteskMax] = nums(step.grotesk)
      expect(groteskMin, `${name}: grotesk minimum is not larger`).toBeGreaterThan(serifMin)
      expect(groteskMax, `${name}: grotesk maximum is not larger`).toBeGreaterThan(serifMax)
    }
  })

  it('tightens leading as the display step grows', () => {
    expect(Number(DISPLAY.hero.groteskLeading)).toBeLessThan(Number(DISPLAY.full.groteskLeading))
    for (const step of Object.values(DISPLAY)) {
      expect(Number(step.groteskLeading)).toBeLessThan(Number(step.serifLeading))
    }
  })
})

describe('contrast against the canvas', () => {
  // Relative luminance and contrast ratio, per WCAG 2.1.
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const relLum = (hex: string) => {
    const [r, g, b] = rgb(hex)
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  }
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [relLum(a), relLum(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }

  const CANVAS = RAMP[0]

  it('clears AA for normal text from step 4 up', () => {
    // Nearly every label on this site is 9-11px mono, so "large text" relief
    // (3:1) does not apply to any of it. Step 4 is the lowest step ever used
    // for type; steps 0-3 are surfaces and rules.
    for (let i = 4; i < RAMP.length; i++) {
      expect(contrast(RAMP[i], CANVAS), `ramp-${i} is unreadable on the canvas`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('keeps hairlines visible without turning them into type', () => {
    expect(contrast(RAMP[2], CANVAS)).toBeGreaterThan(1.4)
    expect(contrast(RAMP[2], CANVAS)).toBeLessThan(2.5)
  })

  it('gives every accent enough contrast to carry small text', () => {
    for (const [name, hex] of Object.entries(ACCENT)) {
      expect(contrast(hex, CANVAS), `accent ${name} is unreadable on the canvas`).toBeGreaterThanOrEqual(4.5)
    }
  })
})
