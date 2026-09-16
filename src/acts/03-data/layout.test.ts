import { describe, it, expect } from 'vitest'
import { placements } from './layout'

const LABELS = ['AI', 'React', 'Docker', 'RAG', 'Node.js', 'C++', 'n8n', 'MongoDB']

describe('placements', () => {
  it('returns one placement per label', () => {
    expect(placements(LABELS)).toHaveLength(LABELS.length)
  })

  it('is deterministic, so every element has a deliberate final position', () => {
    expect(placements(LABELS)).toEqual(placements(LABELS))
  })

  it('uses all four entry directions', () => {
    expect(new Set(placements(LABELS).map(p => p.from)))
      .toEqual(new Set(['left', 'right', 'top', 'bottom']))
  })

  it('keeps final positions inside the viewport with a margin', () => {
    for (const p of placements(LABELS)) {
      expect(p.x).toBeGreaterThanOrEqual(6)
      expect(p.x).toBeLessThanOrEqual(94)
      expect(p.y).toBeGreaterThanOrEqual(8)
      expect(p.y).toBeLessThanOrEqual(92)
    }
  })

  it('varies depth so elements do not sit on one plane', () => {
    expect(new Set(placements(LABELS).map(p => p.depth)).size).toBeGreaterThan(1)
  })

  it('never places two labels at an identical position', () => {
    expect(new Set(placements(LABELS).map(p => `${p.x},${p.y}`)).size).toBe(LABELS.length)
  })

  it('preserves the labels it was given', () => {
    expect(placements(LABELS).map(p => p.label)).toEqual(LABELS)
  })

  it('handles an empty label list', () => {
    expect(placements([])).toEqual([])
  })

  it('handles a single label without dividing by zero', () => {
    const [only] = placements(['AI'])
    expect(Number.isNaN(only.x)).toBe(false)
    expect(Number.isNaN(only.y)).toBe(false)
  })
})
