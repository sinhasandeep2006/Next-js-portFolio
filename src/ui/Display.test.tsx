import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { Display } from './Display'

/**
 * The heading entrance.
 *
 * The failure mode worth guarding is not "the animation looks wrong" — it is
 * "the animation never finished and the heading is parked outside its own
 * mask", which hides the words rather than the motion. Every test here is a
 * variation on: can the reader actually see the heading.
 */

const lines = (html: HTMLElement) =>
  [...html.querySelectorAll('.line-mask > *')] as HTMLElement[]

/** The translateY percentage on a line, as a number. */
const travel = (el: HTMLElement) =>
  Number(el.style.transform.match(/translateY\(([-\d.]+)%\)/)?.[1] ?? NaN)

describe('the display heading', () => {
  it('renders both lines inside one heading element', () => {
    const { container } = render(<Display serif="FROM LOCAL" grotesk="TO LIVE" />)
    const headings = container.querySelectorAll('h1, h2')
    expect(headings).toHaveLength(1)
    expect(headings[0].textContent).toBe('FROM LOCALTO LIVE')
  })

  it('gives the opening screen an h1 and every act an h2', () => {
    const { container: hero } = render(<Display as="h1" serif="SANDEEP" grotesk="SINHA" />)
    expect(hero.querySelector('h1')).not.toBeNull()

    const { container: act } = render(<Display serif="FROM LOCAL" grotesk="TO LIVE" />)
    expect(act.querySelector('h2')).not.toBeNull()
  })

  it('is fully arrived by default, so a heading with no entrance just renders', () => {
    const { container } = render(<Display serif="FROM LOCAL" grotesk="TO LIVE" />)
    for (const line of lines(container)) expect(travel(line)).toBe(0)
  })

  it('comes to rest at exactly zero, never parked short', () => {
    const { container } = render(<Display serif="FROM LOCAL" grotesk="TO LIVE" t={1} />)
    for (const line of lines(container)) expect(travel(line)).toBe(0)
  })

  it('clears the mask completely at the start, including its padding', () => {
    const { container } = render(<Display serif="FROM LOCAL" grotesk="TO LIVE" t={0} />)
    // The mask is taller than the line by 0.2em at each end, so a line that
    // travelled only its own height would still be showing inside the padding.
    for (const line of lines(container)) expect(travel(line)).toBeGreaterThan(100)
  })

  it('lags the grotesk line behind the serif so the pair reads in order', () => {
    const { container } = render(<Display serif="FROM LOCAL" grotesk="TO LIVE" t={0.5} />)
    const [serif, grotesk] = lines(container)
    expect(travel(grotesk)).toBeGreaterThan(travel(serif))
  })

  it('has the serif already moving while the grotesk still waits', () => {
    const { container } = render(<Display serif="FROM LOCAL" grotesk="TO LIVE" t={0.15} />)
    const [serif, grotesk] = lines(container)
    expect(travel(serif)).toBeLessThan(150)
    expect(travel(grotesk)).toBe(150)
  })

  it('eases out rather than running linear', () => {
    const { container } = render(<Display serif="FROM LOCAL" grotesk="TO LIVE" t={0.5} />)
    const [serif] = lines(container)
    // Linear would leave exactly half the travel at the halfway point. Ease-out
    // covers most of the distance early, so far less should remain.
    expect(travel(serif)).toBeLessThan(75)
  })

  it('never leaves a line mid-travel for an out-of-range or NaN progress', () => {
    for (const t of [-3, 42, NaN]) {
      const { container } = render(<Display serif="FROM LOCAL" grotesk="TO LIVE" t={t} />)
      for (const line of lines(container)) {
        expect(Number.isNaN(travel(line)), `t=${t} produced a NaN transform`).toBe(false)
        expect(travel(line)).toBeGreaterThanOrEqual(0)
        expect(travel(line)).toBeLessThanOrEqual(150)
      }
    }
  })

  it('scrubs without a transition, so a scroll-driven heading cannot lag the wheel', () => {
    const { container } = render(<Display serif="FROM LOCAL" grotesk="TO LIVE" t={0.5} />)
    for (const line of lines(container)) expect(line.style.transition).toBe('')
  })

  it('runs on a clock when asked, for the one heading that arrives on load', () => {
    const { container } = render(
      <Display serif="SANDEEP" grotesk="SINHA" t={1} transitionMs={1100} />,
    )
    for (const line of lines(container)) expect(line.style.transition).toContain('1100ms')
  })

  it('cancels the mask padding so the entrance costs no layout', () => {
    const { container } = render(<Display serif="FROM LOCAL" grotesk="TO LIVE" />)
    for (const mask of container.querySelectorAll('.line-mask')) {
      const s = (mask as HTMLElement).style
      expect(s.paddingTop).toBe('0.2em')
      expect(s.marginBottom).toBe('-0.2em')
    }
  })
})
