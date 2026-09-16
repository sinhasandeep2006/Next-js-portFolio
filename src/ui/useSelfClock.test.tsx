import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, cleanup, act } from '@testing-library/react'
import { useSelfClock } from './useSelfClock'

function Probe({ running, capMs }: { running: boolean; capMs?: number }) {
  const elapsed = useSelfClock(running, capMs)
  return <span data-testid="t">{Math.round(elapsed)}</span>
}

const read = (c: HTMLElement) => Number(c.querySelector('[data-testid="t"]')!.textContent)

/** Advances both the interval and the performance.now() the hook reads. */
function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

let reduced = false

beforeEach(() => {
  cleanup()
  reduced = false
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: q.includes('reduce') ? reduced : false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  }))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useSelfClock', () => {
  it('stays at zero until it is running', () => {
    const { container } = render(<Probe running={false} />)
    advance(2000)
    expect(read(container)).toBe(0)
  })

  it('advances on its own once running, with no further input', () => {
    const { container } = render(<Probe running />)
    advance(1000)
    // The whole point: nothing scrolled, nothing was clicked, time simply passed.
    expect(read(container)).toBeGreaterThan(0)
  })

  it('resets when it stops, so the sequence replays on return', () => {
    const { container, rerender } = render(<Probe running />)
    advance(1000)
    expect(read(container)).toBeGreaterThan(0)

    rerender(<Probe running={false} />)
    act(() => {})
    expect(read(container)).toBe(0)
  })

  it('never runs past its cap', () => {
    const { container } = render(<Probe running capMs={500} />)
    advance(5000)
    expect(read(container)).toBeLessThanOrEqual(500)
  })

  it('jumps straight to the end under a reduced-motion preference', () => {
    reduced = true
    const { container } = render(<Probe running capMs={9000} />)
    // No timers advanced at all — an autoplaying sequence is exactly what the
    // preference is about, so the finished state is presented, not performed.
    expect(read(container)).toBe(9000)
  })
})
