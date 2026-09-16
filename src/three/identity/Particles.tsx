'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { buildBuffer, NODE_EVERY, PHASES, type Phase } from './buffers'
import { blendFor, fieldOpacity, LEGS, RETIRE_ACT } from './phase'
import { useScrollStore } from '@/scroll/store'
import { actProgress } from '@/scroll/progress'
import { RAMP, TIMING, spectrumAt } from '@/design/tokens'
import { loadPortraitBuffer } from './portrait'
import { buildDelays, buildSpeeds, burstProgress, overshoot } from './burst'
import { identity } from '@/content/content'

const dummy = new THREE.Object3D()
const colour = new THREE.Color()

/** The field must stay subordinate to text at every phase. */

export function Particles({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const material = useRef<THREE.MeshBasicMaterial>(null)
  const coloured = useRef(false)
  const reducedMotion = useMemo(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  // All five buffers are built once. They are plain Float32Arrays, not GPU
  // resources, so holding all five costs a few MB of RAM and zero VRAM.
  const buffers = useMemo(() => {
    const map = {} as Record<Phase, Float32Array>
    for (const p of PHASES) map[p] = buildBuffer(p, count)
    return map
  }, [count])

  // The photo is sampled after mount and swapped in. Until it resolves — or if
  // it never does — the procedural head form stands, which the design treats as
  // a legitimate final answer rather than a placeholder.
  const [photoReady, setPhotoReady] = useState(false)
  useEffect(() => {
    if (!identity.portrait) return
    let cancelled = false
    void loadPortraitBuffer(identity.portrait, count).then((buf) => {
      if (cancelled || !buf) return
      buffers.portrait.set(buf)
      // Shatter derives from the portrait, so it must follow the same form.
      const shattered = new Float32Array(buf.length)
      for (let i = 0; i < buf.length; i += 3) {
        const mag = 1.9 + ((i * 2654435761) % 1000) / 1000 * 1.4
        shattered[i] = buf[i] * mag
        shattered[i + 1] = buf[i + 1] * mag
        shattered[i + 2] = buf[i + 2] * mag + (((i * 40503) % 1000) / 1000 - 0.5) * 6
      }
      buffers.shatter.set(shattered)
      setPhotoReady(true)
    })
    return () => { cancelled = true }
  }, [buffers, count])
  void photoReady

  /** Per-particle burst timing. Built once; the burst is deterministic. */
  const delays = useMemo(() => buildDelays(count), [count])
  const speeds = useMemo(() => buildSpeeds(count), [count])

  /** Live positions, damped toward the blend target each frame. */
  const current = useMemo(() => buildBuffer('scattered', count), [count])

  useFrame((state, dt) => {
    const m = mesh.current
    if (!m) return

    // Read the store without subscribing — subscribing would re-render the
    // scene on every scroll event, the exact cost this canvas exists to avoid.
    const { scrollY, viewportH, ranges } = useScrollStore.getState()
    const progresses: Record<string, number> = {}
    for (const act of [...LEGS.map((l) => l.act), RETIRE_ACT]) {
      const r = ranges[act]
      progresses[act] = r ? actProgress(scrollY, r, viewportH) : 0
    }

    const leg = blendFor(progresses)
    const { from, to } = leg
    // The S completes at 55% of its act, while the act's sticky frame (and its
    // side labels) is still pinned, instead of only resolving as it scrolls away.
    const mix = to === 'portrait' && from !== to ? Math.min(1, leg.mix / 0.55) : leg.mix
    const a = buffers[from]
    const b = buffers[to]

    // Idle life for the monogram: a slow sway, a float and twinkling nodes,
    // strongest when the S is whole and gone by the time it shatters.
    const time = state.clock.elapsedTime
    const present = to === 'portrait' ? mix : from === 'portrait' ? 1 - mix : 0
    const alive = reducedMotion ? 0 : present
    m.rotation.y = Math.sin(time * 0.35) * 0.4 * alive
    m.position.y = Math.sin(time * 0.8) * 0.12 * alive
    // The monogram and its orbit are ~11 units wide; on a portrait phone the
    // frustum is barely 6, so shrink to fit while the S is on screen.
    const visibleW = 2 * 18 * Math.tan((21 * Math.PI) / 180) * state.viewport.aspect
    m.scale.setScalar(1 + (Math.min(1, visibleW / 11.5) - 1) * present)

    // Damped follow rather than a hard set, so scroll jitter never reads as
    // particle jitter. k = 6 is fast enough to still feel locked to the scroll.
    const k = 1 - Math.exp(-6 * Math.min(dt, 0.1))

    // The opening screen must be calm and almost empty, and nothing may run
    // underneath text meant to be read. The scattered buffer is the "before"
    // state, so the field stays invisible until initialization actually
    // begins, then resolves over the first 40% of that act.
    if (material.current) {
      const target = fieldOpacity(progresses)
      material.current.opacity += (target - material.current.opacity) * k
      material.current.visible = material.current.opacity > 0.01
    }

    // The shatter is the one leg that does NOT interpolate uniformly: every
    // particle gets its own departure moment and speed, so the figure comes
    // apart in waves and tears away rather than scaling up as a whole.
    const bursting = to === 'shatter'

    for (let i = 0; i < count; i++) {
      const o = i * 3

      let mixI = mix
      let throwOut = 0
      if (bursting) {
        mixI = burstProgress(mix, delays[i])
        throwOut = overshoot(mixI, speeds[i])
      }

      let tx = a[o] + (b[o] - a[o]) * mixI
      let ty = a[o + 1] + (b[o + 1] - a[o + 1]) * mixI
      let tz = a[o + 2] + (b[o + 2] - a[o + 2]) * mixI

      if (throwOut > 0) {
        // Overshoot along the particle's own outward direction, so debris
        // overruns its target and recoils instead of arriving and stopping.
        tx += (b[o] - a[o]) * throwOut
        ty += (b[o + 1] - a[o + 1]) * throwOut
        tz += (b[o + 2] - a[o + 2]) * throwOut
      }

      // Released particles chase their target harder than settled ones, which
      // is what makes the moment of departure feel like an impact.
      const follow = bursting ? k * (1 + speeds[i] * 1.6) : k
      const f = follow > 1 ? 1 : follow

      current[o] += (tx - current[o]) * f
      current[o + 1] += (ty - current[o + 1]) * f
      current[o + 2] += (tz - current[o + 2]) * f

      dummy.position.set(current[o], current[o + 1], current[o + 2])
      if (bursting && mixI > 0) {
        // Tumble, so fragments read as debris rather than drifting dots.
        const spin = mixI * speeds[i] * 6
        dummy.rotation.set(spin, spin * 1.3, 0)
      } else {
        dummy.rotation.set(0, 0, 0)
      }
      // Nodes are the wireframe's vertices: larger, so they flare under the glow.
      dummy.scale.setScalar(
        i % NODE_EVERY === 0 ? 3.2 * (1 + Math.sin(time * 2.2 + i) * 0.35 * alive) : 1,
      )
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true

    // Paint each particle from the spectrum by its height in the portrait, so
    // the 3D figure and the ASCII one carry the same gradient. Done once, on
    // the frame the portrait buffer first arrives, rather than every frame.
    // Waits for photoReady when a photo is configured: colouring against the
    // procedural form would map the gradient onto one the visitor never sees.
    if ((photoReady || !identity.portrait) && !coloured.current) {
      const portrait = buffers.portrait
      let minY = Infinity
      let maxY = -Infinity
      for (let i = 1; i < portrait.length; i += 3) {
        if (portrait[i] < minY) minY = portrait[i]
        if (portrait[i] > maxY) maxY = portrait[i]
      }
      const span = Math.max(maxY - minY, 1e-6)
      for (let i = 0; i < count; i++) {
        // Indigo at the top sweeping to violet at the base; nodes run near white.
        const t = 1 - (portrait[i * 3 + 1] - minY) / span
        colour.set(spectrumAt(0.33 + t * 0.34, i % NODE_EVERY === 0 ? 0.8 : 0.3))
        m.setColorAt(i, colour)
      }
      const instanceColor = m.instanceColor as THREE.InstancedBufferAttribute | null
      if (instanceColor) instanceColor.needsUpdate = true
      coloured.current = true
    }

    // Parallax, capped at the design's ±6px equivalent in world units.
    const cap = TIMING.parallaxCapPx / 100
    state.camera.position.x += (state.pointer.x * cap - state.camera.position.x) * k
    state.camera.position.y += (state.pointer.y * cap - state.camera.position.y) * k
    state.camera.lookAt(0, 0, 0)
  })

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, count]}
      frustumCulled={false}
    >
      <sphereGeometry args={[0.021, 6, 6]} />
      <meshBasicMaterial
        ref={material}
        color={RAMP[8]}
        transparent
        opacity={0}
        // Additive, so dense edges and struts build into glowing lines while the
        // sparse fill stays a faint glass.
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  )
}
