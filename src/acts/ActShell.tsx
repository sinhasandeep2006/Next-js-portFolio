'use client'
import { useEffect, useRef } from 'react'
import { useScrollStore } from '@/scroll/store'
import { ACTS } from './registry'

type Props = {
  actId: string
  className?: string
  /** True once the act has reached its declared static end-state. */
  complete?: boolean
  children: React.ReactNode
}

/**
 * Every act mounts through this shell. It owns exactly two responsibilities:
 * measuring the act's pixel range into the scroll store, and publishing the
 * data attributes the Playwright suite asserts against.
 */
export function ActShell({ actId, className = '', complete = false, children }: Props) {
  const ref = useRef<HTMLElement>(null)
  const meta = ACTS.find((a) => a.id === actId)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const { registerAct, unregisterAct } = useScrollStore.getState()

    const measure = () => registerAct(actId, el.offsetTop, el.offsetHeight)
    measure()

    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)

    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      unregisterAct(actId)
    }
  }, [actId])

  return (
    <section
      ref={ref}
      id={actId}
      data-act={actId}
      data-act-state={complete ? 'complete' : 'pending'}
      style={{ minHeight: `${meta?.heightVh ?? 100}vh` }}
      className={`relative w-full ${className}`}
    >
      {children}
    </section>
  )
}
