export const PHASES = ['scattered', 'lattice', 'portrait', 'shatter', 'project'] as const
export type Phase = (typeof PHASES)[number]

/** Performance budget. One InstancedMesh, never per-particle meshes. */
export const PARTICLE_COUNT = { desktop: 18000, mobile: 4500 } as const

/** Deterministic PRNG — buffers must be reproducible so tests can assert them. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Bowl radius of the S, the depth of its stroke, and the yaw that shows that depth. */
const S_R = 2
const S_SQUASH = 1
const S_DEPTH = 1
const S_YAW = -0.3
/** Cross-sections along the stroke: the struts of the wireframe. */
const S_STATIONS = 26
/** Every NODE_EVERY-th particle sits exactly on a strut corner and is drawn larger. */
export const NODE_EVERY = 90

/** Centreline point, in-plane unit normal and stroke width at s in 0…1. */
function sFrame(s: number) {
  // Two elliptical bowls meeting at the origin: the upper one runs
  // counter-clockwise from the top-right terminal down to the spine, the lower
  // one clockwise from the spine to the bottom-left terminal. Tangents match at
  // the join, so the stroke reads as one continuous letter.
  const up = s < 0.5
  const u = up ? s * 2 : (s - 0.5) * 2
  const a = up ? 0.3 + (1.5 * Math.PI - 0.3) * u : 0.5 * Math.PI - 1.35 * Math.PI * u
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const nl = Math.hypot(cos, S_SQUASH * sin)
  // Serif stress: thin across the top and bottom of each bowl, thick down the
  // sides and through the spine.
  const w = 0.4 + 0.55 * Math.abs(cos) + 0.45 * Math.exp(-(((s - 0.5) / 0.1) ** 2))
  return {
    x: cos * S_R * S_SQUASH,
    y: (up ? S_R : -S_R) + sin * S_R,
    nx: cos / nl,
    ny: (S_SQUASH * sin) / nl,
    w,
  }
}

/** A point on the S ribbon: e runs across the stroke, d through its depth, both −1…1. */
function sPoint(s: number, e: number, d: number) {
  const f = sFrame(s)
  const px = f.x + f.nx * e * f.w * 0.5
  const pz = d * S_DEPTH * 0.5
  return {
    x: px * Math.cos(S_YAW) + pz * Math.sin(S_YAW),
    y: f.y + f.ny * e * f.w * 0.5,
    z: -px * Math.sin(S_YAW) + pz * Math.cos(S_YAW),
  }
}

/**
 * The S monogram as a glowing wireframe, with its construction scaffold.
 *
 * With no photo supplied this procedural form IS the final answer, not a
 * degraded placeholder — the design prefers stylised geometry over a literal
 * avatar. Density does the drawing: most particles crowd the ribbon's four
 * edges and its cross-section struts, so under additive blending those read as
 * lines while the sparse fill reads as glass.
 */
function portraitPoint(rand: () => number, i: number) {
  const side = () => (rand() < 0.5 ? -1 : 1)
  const j = () => (rand() - 0.5) * 0.04

  if (i % NODE_EVERY === 0) {
    const k = (i / NODE_EVERY) % (S_STATIONS + 1)
    return sPoint(k / S_STATIONS, side(), side())
  }

  const r = rand()
  if (r < 0.5) {
    // The four long edges of the ribbon.
    const p = sPoint(rand(), side(), side())
    return { x: p.x + j(), y: p.y + j(), z: p.z + j() }
  }
  if (r < 0.64) {
    // Struts: the rectangular cross-section at a fixed station.
    const s = Math.floor(rand() * (S_STATIONS + 1)) / S_STATIONS
    const t = rand() * 4
    const e = t < 1 ? t * 2 - 1 : t < 2 ? 1 : t < 3 ? 1 - (t - 2) * 2 : -1
    const d = t < 1 ? -1 : t < 2 ? (t - 1) * 2 - 1 : t < 3 ? 1 : 1 - (t - 3) * 2
    return sPoint(s, e, d)
  }
  if (r < 0.78) {
    // Glass: a sparse fill over the front and back faces.
    return sPoint(rand(), rand() * 2 - 1, side())
  }

  // Construction scaffold around the letter.
  const q = rand()
  const th = rand() * Math.PI * 2
  if (q < 0.3) return { x: Math.cos(th) * 3.2, y: 5.2 + Math.sin(th) * 0.35, z: Math.sin(th) * 1.4 }
  if (q < 0.6) return { x: Math.cos(th) * 3.8, y: -5.3 - Math.sin(th) * 0.45, z: Math.sin(th) * 1.6 }
  if (q < 0.78) {
    // Dashed orbit through the middle of the letter.
    const dash = ((Math.floor(rand() * 40) * 2 + rand() * 0.8) / 80) * Math.PI * 2
    return { x: Math.cos(dash) * 5, y: -0.4 + Math.sin(dash) * 1.2, z: Math.sin(dash) * 2 }
  }
  if (q < 0.9) return { x: 0, y: (rand() - 0.5) * 12.6, z: 0 }
  // Vertical guide rules either side.
  const gx = (rand() < 0.5 ? 2.6 : 3.6) * side()
  return { x: gx, y: (rand() - 0.5) * 9, z: 0 }
}

/**
 * Target positions for one narrative phase.
 *
 * Particles are never created or destroyed between phases — the InstancedMesh
 * lerps from whichever buffer it currently holds toward the next, which is what
 * makes the portrait breaking into project particles read as one continuous
 * object rather than a crossfade.
 */
export function buildBuffer(phase: Phase, count: number, seed = 7): Float32Array {
  const out = new Float32Array(count * 3)
  const rand = mulberry32(seed)

  for (let i = 0; i < count; i++) {
    const o = i * 3
    switch (phase) {
      case 'scattered': {
        // A loose cloud with no structure — the state before initialization.
        out[o] = (rand() - 0.5) * 24
        out[o + 1] = (rand() - 0.5) * 16
        out[o + 2] = (rand() - 0.5) * 18
        break
      }
      case 'lattice': {
        // A regular grid: keywords and figures taking deliberate positions.
        const side = Math.max(1, Math.ceil(Math.cbrt(Math.max(count, 1))))
        const x = i % side
        const y = Math.floor(i / side) % side
        const z = Math.floor(i / (side * side))
        out[o] = (x / side - 0.5) * 20
        out[o + 1] = (y / side - 0.5) * 12
        out[o + 2] = (z / side - 0.5) * 10
        break
      }
      case 'portrait': {
        const p = portraitPoint(rand, i)
        out[o] = p.x
        out[o + 1] = p.y
        out[o + 2] = p.z
        break
      }
      case 'shatter': {
        // The portrait blown outward along its own radius.
        const p = portraitPoint(rand, i)
        const mag = 1.9 + rand() * 1.4
        out[o] = p.x * mag
        out[o + 1] = p.y * mag
        out[o + 2] = p.z * mag + (rand() - 0.5) * 6
        break
      }
      case 'project': {
        // A flat screen-plane grid that becomes the project face. Z is held
        // near zero so it reads as a surface rather than a cloud.
        const cols = Math.max(1, Math.ceil(Math.sqrt(Math.max(count, 1))))
        const cx = i % cols
        const cy = Math.floor(i / cols)
        out[o] = (cx / cols - 0.5) * 18
        out[o + 1] = (cy / cols - 0.5) * 10
        out[o + 2] = (rand() - 0.5) * 0.3
        break
      }
    }
  }
  return out
}
