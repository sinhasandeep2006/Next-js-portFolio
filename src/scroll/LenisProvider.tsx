'use client'
import { useEffect } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useScrollStore } from './store'

gsap.registerPlugin(ScrollTrigger)

/** The live instance, so navigation can scroll through Lenis instead of around it. */
let active: Lenis | null = null

/** Smooth-scrolls to an element id; a plain jump under reduced motion. */
export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  if (active) active.scrollTo(el)
  else el.scrollIntoView()
}

/** Freezes the page under a full-screen overlay so the acts don't advance behind it. */
export function lockScroll(on: boolean) {
  if (active) {
    if (on) active.stop()
    else active.start()
  } else document.documentElement.style.overflow = on ? 'hidden' : ''
}

export function LenisProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const { setScrollY, setViewportH } = useScrollStore.getState()

    setViewportH(window.innerHeight)
    const onResize = () => {
      setViewportH(window.innerHeight)
      ScrollTrigger.refresh()
    }
    window.addEventListener('resize', onResize)

    // Reduced motion gets native scrolling — smooth-scroll easing is itself
    // motion, and animating for its own sake is exactly what the design forbids.
    if (reduced) {
      const onScroll = () => setScrollY(window.scrollY)
      onScroll()
      window.addEventListener('scroll', onScroll, { passive: true })
      return () => {
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', onResize)
      }
    }

    const lenis = new Lenis({ duration: 1.1, smoothWheel: true })
    active = lenis
    lenis.on('scroll', (e: { scroll: number }) => {
      setScrollY(e.scroll)
      ScrollTrigger.update()
    })

    // One ticker drives both, so GSAP and Lenis cannot desynchronise.
    const raf = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(raf)
      lenis.destroy()
      active = null
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return <>{children}</>
}
