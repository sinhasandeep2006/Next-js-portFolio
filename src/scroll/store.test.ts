import { describe, it, expect, beforeEach } from 'vitest'
import { useScrollStore, getActProgress } from './store'

const reset = () => useScrollStore.setState({ scrollY: 0, viewportH: 1000, ranges: {} })

describe('scroll store', () => {
  beforeEach(reset)

  it('registers an act range', () => {
    useScrollStore.getState().registerAct('a', 2000, 1000)
    expect(useScrollStore.getState().ranges.a).toEqual({ top: 2000, height: 1000 })
  })

  it('unregisters an act range', () => {
    const s = useScrollStore.getState()
    s.registerAct('a', 2000, 1000)
    s.unregisterAct('a')
    expect(useScrollStore.getState().ranges.a).toBeUndefined()
  })

  it('re-registering an act replaces rather than duplicates its range', () => {
    const s = useScrollStore.getState()
    s.registerAct('a', 2000, 1000)
    s.registerAct('a', 4000, 500)
    expect(useScrollStore.getState().ranges.a).toEqual({ top: 4000, height: 500 })
    expect(Object.keys(useScrollStore.getState().ranges)).toHaveLength(1)
  })

  it('unregistering one act leaves the others intact', () => {
    const s = useScrollStore.getState()
    s.registerAct('a', 0, 100)
    s.registerAct('b', 100, 100)
    s.unregisterAct('a')
    expect(Object.keys(useScrollStore.getState().ranges)).toEqual(['b'])
  })

  it('computes progress for a registered act', () => {
    useScrollStore.getState().registerAct('a', 2000, 1000)
    useScrollStore.setState({ scrollY: 2000 })
    expect(getActProgress('a')).toBeCloseTo(0.5, 5)
  })

  it('returns 0 for an unregistered act rather than throwing', () => {
    expect(getActProgress('nope')).toBe(0)
  })

  it('tracks scroll position', () => {
    useScrollStore.getState().setScrollY(1234)
    expect(useScrollStore.getState().scrollY).toBe(1234)
  })

  it('tracks viewport height', () => {
    useScrollStore.getState().setViewportH(768)
    expect(useScrollStore.getState().viewportH).toBe(768)
  })
})
