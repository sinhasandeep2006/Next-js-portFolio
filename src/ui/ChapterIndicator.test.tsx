import { describe, it, expect, beforeEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { ChapterIndicator } from './ChapterIndicator'
import { useScrollStore } from '@/scroll/store'

beforeEach(() => {
  cleanup()
  useScrollStore.setState({ scrollY: 0, viewportH: 1000, ranges: {} })
})

describe('ChapterIndicator', () => {
  it('shows the first chapter before any act has registered', () => {
    const { container } = render(<ChapterIndicator />)
    expect(container.textContent).toContain('01')
    expect(container.textContent).toContain('IDENTITY')
  })

  it('shows the total chapter count, not the act count', () => {
    const { container } = render(<ChapterIndicator />)
    expect(container.textContent).toContain('09')
    expect(container.textContent).not.toContain('16')
  })

  it('advances to the chapter of the act currently in view', () => {
    useScrollStore.setState({
      scrollY: 5000, viewportH: 1000,
      ranges: { '13-deploy': { top: 5000, height: 2000 } },
    })
    const { container } = render(<ChapterIndicator />)
    expect(container.textContent).toContain('DEPLOY')
  })

  it('picks the act nearest the viewport centre when two are registered', () => {
    useScrollStore.setState({
      scrollY: 5000, viewportH: 1000,
      ranges: {
        '12-build-log': { top: 1000, height: 1000 },
        '13-deploy': { top: 5000, height: 2000 },
      },
    })
    const { container } = render(<ChapterIndicator />)
    expect(container.textContent).toContain('DEPLOY')
  })

  it('exposes the chapter for Playwright', () => {
    const { container } = render(<ChapterIndicator />)
    expect(container.querySelector('[data-chapter="IDENTITY"]')).not.toBeNull()
  })
})
