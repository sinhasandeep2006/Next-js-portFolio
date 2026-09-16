import { create } from 'zustand'
import { actProgress, type ActRange } from './progress'

type ScrollState = {
  scrollY: number
  viewportH: number
  ranges: Record<string, ActRange>
  setScrollY: (y: number) => void
  setViewportH: (h: number) => void
  registerAct: (id: string, top: number, height: number) => void
  unregisterAct: (id: string) => void
}

/**
 * The timeline clock. This is the ONLY place in the application permitted to
 * hold scroll position; both GSAP choreography and useFrame sample it, which is
 * what prevents DOM and WebGL drifting apart at transition boundaries.
 */
export const useScrollStore = create<ScrollState>((set) => ({
  scrollY: 0,
  viewportH: typeof window === 'undefined' ? 1000 : window.innerHeight,
  ranges: {},
  setScrollY: (scrollY) => set({ scrollY }),
  setViewportH: (viewportH) => set({ viewportH }),
  registerAct: (id, top, height) =>
    set((s) => ({ ranges: { ...s.ranges, [id]: { top, height } } })),
  unregisterAct: (id) =>
    set((s) => {
      const next = { ...s.ranges }
      delete next[id]
      return { ranges: next }
    }),
}))

/**
 * Non-reactive progress read. Use inside useFrame — subscribing a 3D scene to
 * the store would re-render it on every scroll event, which is exactly the cost
 * the persistent canvas exists to avoid.
 */
export function getActProgress(actId: string): number {
  const { scrollY, viewportH, ranges } = useScrollStore.getState()
  const range = ranges[actId]
  if (!range) return 0
  return actProgress(scrollY, range, viewportH)
}
