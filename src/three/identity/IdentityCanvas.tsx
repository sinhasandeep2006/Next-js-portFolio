'use client'
import { Canvas } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { Particles } from './Particles'
import { PARTICLE_COUNT } from './buffers'
import { RAMP } from '@/design/tokens'

/**
 * The one canvas that exists at page load. Fixed behind all DOM content, it
 * spans acts 02-07; every other scene lazy-mounts.
 */
export function IdentityCanvas() {
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mobile = window.matchMedia('(max-width: 768px)').matches
    // Reduced motion still gets the composition - just the mobile budget, since
    // its value is the static end-state rather than the choreography.
    setCount(mobile || reduced ? PARTICLE_COUNT.mobile : PARTICLE_COUNT.desktop)
  }, [])

  if (count === null) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 18], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        dpr={[1, 1.75]}
      >
        <fog attach="fog" args={[RAMP[0], 18, 40]} />
        <Particles count={count} />
      </Canvas>
    </div>
  )
}
