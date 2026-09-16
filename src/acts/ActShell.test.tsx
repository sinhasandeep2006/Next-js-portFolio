import { describe, it, expect, beforeEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { ActShell } from './ActShell'
import { useScrollStore } from '@/scroll/store'
import { ACTS } from './registry'

beforeEach(() => {
  cleanup()
  useScrollStore.setState({ scrollY: 0, viewportH: 1000, ranges: {} })
})

const shell = (props: Partial<{ complete: boolean }> = {}) =>
  render(
    <ActShell actId="07-projects" {...props}>
      payload
    </ActShell>,
  )

const root = (c: HTMLElement) => c.querySelector('[data-act="07-projects"]')

describe('ActShell', () => {
  it('registers its act on mount', () => {
    shell()
    expect(useScrollStore.getState().ranges['07-projects']).toBeDefined()
  })

  it('unregisters on unmount so a lazy act leaves no phantom range', () => {
    const { unmount } = shell()
    unmount()
    expect(useScrollStore.getState().ranges['07-projects']).toBeUndefined()
  })

  it('exposes the act id for Playwright', () => {
    const { container } = shell()
    expect(root(container)).not.toBeNull()
  })

  it('reports pending state by default', () => {
    const { container } = shell()
    expect(root(container)?.getAttribute('data-act-state')).toBe('pending')
  })

  it('reports complete when the end-state is reached', () => {
    const { container } = shell({ complete: true })
    expect(root(container)?.getAttribute('data-act-state')).toBe('complete')
  })

  it('applies the height declared in the registry', () => {
    // Read from the registry rather than repeating the number: this is testing
    // that the shell honours the declared height, not what that height is, and
    // a hardcoded copy just breaks every time the pacing is tuned.
    const declared = ACTS.find((a) => a.id === '07-projects')!.heightVh
    const { container } = shell()
    expect((root(container) as HTMLElement).style.minHeight).toBe(`${declared}vh`)
  })

  it('falls back to one viewport for an act absent from the registry', () => {
    const { container } = render(<ActShell actId="not-in-registry">x</ActShell>)
    const el = container.querySelector('[data-act="not-in-registry"]') as HTMLElement
    expect(el.style.minHeight).toBe('100vh')
  })

  it('renders its children', () => {
    const { getByText } = shell()
    expect(getByText('payload')).toBeTruthy()
  })
})
