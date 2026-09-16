'use client'
import { useScrollStore } from './store'
import { actProgress } from './progress'

/** Reactive progress read, for DOM components. 3D code uses getActProgress. */
export function useActProgress(actId: string): number {
  return useScrollStore((s) => {
    const range = s.ranges[actId]
    return range ? actProgress(s.scrollY, range, s.viewportH) : 0
  })
}
