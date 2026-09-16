import { describe, it, expect } from 'vitest'
import { barFor } from './bar'

describe('barFor', () => {
  it('renders ten cells', () => {
    expect([...barFor(0).blocks]).toHaveLength(10)
    expect([...barFor(1).blocks]).toHaveLength(10)
    expect([...barFor(0.37).blocks]).toHaveLength(10)
  })

  it('is empty at the start', () => {
    expect(barFor(0).blocks).toBe('\u25A1'.repeat(10))
    expect(barFor(0).pct).toBe(0)
  })

  it('is full at the end', () => {
    expect(barFor(1).blocks).toBe('\u25A0'.repeat(10))
    expect(barFor(1).pct).toBe(100)
  })

  it('fills proportionally', () => {
    expect(barFor(0.5).blocks).toBe('\u25A0'.repeat(5) + '\u25A1'.repeat(5))
    expect(barFor(0.5).pct).toBe(50)
  })

  it('walks the four labels in order', () => {
    expect(barFor(0.1).label).toBe('Loading identity...')
    expect(barFor(0.45).label).toBe('Loading experience...')
    expect(barFor(0.75).label).toBe('Loading projects...')
    expect(barFor(1).label).toBe('SYSTEM READY.')
  })

  it('clamps out-of-range progress', () => {
    expect(barFor(-1).pct).toBe(0)
    expect(barFor(9).pct).toBe(100)
  })

  it('never reports 100% before it is actually complete', () => {
    expect(barFor(0.99).pct).toBeLessThan(100)
  })
})
