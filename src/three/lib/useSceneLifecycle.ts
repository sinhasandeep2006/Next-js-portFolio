'use client'
import { useEffect, useRef, useState } from 'react'

/**
 * Mounts a lazy scene when it is within one viewport of entering, and unmounts
 * it once it is a full viewport away. Every lazy set piece uses this, so no
 * scene can leak by forgetting to clean up.
 */
export function useSceneLifecycle() {
  const ref = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => setMounted(entry.isIntersecting),
      { rootMargin: '100% 0px 100% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return { mounted, ref }
}
