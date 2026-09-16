/**
 * Turns a photograph into particle positions.
 *
 * A plain luminance threshold fails on the supplied source: the brightest
 * region is the blue wall *behind* the subject, while hair and clothing are
 * near-black against a near-black doorway. Thresholding on brightness would
 * carve out the background and lose the person entirely.
 *
 * So the mask keys on warmth instead — red minus blue. Skin is strongly
 * red-dominant; the blue-lit background is the opposite; neutral blacks score
 * near zero. That separates subject from backdrop on a source where brightness
 * cannot, and it yields a face-and-shoulders form rather than a rectangle.
 */

/** Warmth above which a pixel is skin rather than neutral surround. */
const WARM_FLOOR = 0.04
/** Luminance above which a pixel is the lit shirt rather than the wall. */
const BRIGHT_FLOOR = 0.45

/**
 * Per-pixel likelihood that a pixel belongs to the subject. 0…1.
 *
 * Two channels, because the subject is made of two very different materials
 * and each needs its own test. Thresholds are set from measurements of the
 * source photograph, not chosen by eye:
 *
 *   skin    warmth +0.25…+0.38   (cheek, forehead, neck)
 *   beard   warmth +0.07
 *   shirt   luminance 0.78…0.88
 *   wall    warmth +0.01…+0.02, luminance 0.16…0.20   <- must fail both
 *
 * The wall is the thing being excluded, and it loses on warmth and on
 * brightness, which is what makes the silhouette clean.
 */
export function pixelScore(r: number, g: number, b: number): number {
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  const warmth = (r - b) / 255

  // Warm material. Luminance modulates density, so the lit side of the face
  // carries more particles than the shadowed side.
  const warm =
    warmth > WARM_FLOOR
      ? Math.pow(Math.min(1, warmth / 0.4), 0.7) * (0.3 + 0.7 * lum)
      : 0

  // Bright neutral material: the shirt, which carries no warmth at all and
  // would otherwise be discarded along with the background.
  const bright = lum > BRIGHT_FLOOR ? Math.min(1, (lum - BRIGHT_FLOOR) / 0.45) : 0

  return Math.max(warm, bright)
}

/** Luminance below which a pixel is dark enough to be hair, beard or shadow. */
const DARK_CEIL = 0.14
/** Score assigned to grown dark pixels. Low, so hair reads as mass not detail. */
const DARK_SCORE = 0.3

/**
 * Grows the subject mask into adjacent dark pixels.
 *
 * Hair, beard and shadowed edges are too dark for the warmth test and too dark
 * for the brightness test, so a per-pixel mask loses them entirely — the figure
 * comes out bald, with no neck line and no jaw.
 *
 * They cannot be recovered by luminance alone either: hair measures 0.023 and
 * the photo's dark corners measure 0.020, which is the same number. What
 * separates them is adjacency — hair touches the face, the corners touch
 * nothing. So the mask floods outward from confirmed subject pixels into dark
 * neighbours, and the corners, having no seed to grow from, stay empty.
 */
export function growIntoDark(
  scores: Float32Array,
  lums: Float32Array,
  width: number,
  height: number,
  iterations = 14,
): Float32Array {
  let out = Float32Array.from(scores)

  for (let pass = 0; pass < iterations; pass++) {
    // Each pass reads a snapshot and writes a fresh buffer, so a pixel that
    // joins the mask cannot seed its neighbour until the NEXT pass. Growing
    // in place would let one linear scan flood an entire connected region and
    // `iterations` would bound nothing.
    const prev = out
    const next = Float32Array.from(prev)
    let grew = false

    for (let idx = 0; idx < width * height; idx++) {
      if (prev[idx] > 0) continue
      if (lums[idx] > DARK_CEIL) continue

      const x = idx % width
      const y = (idx / width) | 0
      let neighbour = false
      for (let dy = -1; dy <= 1 && !neighbour; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          if (prev[ny * width + nx] > 0) {
            neighbour = true
            break
          }
        }
      }
      if (neighbour) {
        next[idx] = DARK_SCORE
        grew = true
      }
    }

    out = next
    if (!grew) break
  }
  return out
}

/** Per-pixel scores and luminances for a frame. */
export function scoreFrame(data: Uint8ClampedArray) {
  const n = data.length / 4
  const scores = new Float32Array(n)
  const lums = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const o = i * 4
    scores[i] = pixelScore(data[o], data[o + 1], data[o + 2])
    lums[i] = (0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255
  }
  return { scores, lums }
}

/** Deterministic PRNG so a given photo always yields the same composition. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type SampledPoint = { x: number; y: number; weight: number }

/**
 * Rejection-samples `count` points from RGBA pixel data, weighted by score.
 * Returns normalised coordinates: x and y each in −0.5…0.5, y up.
 */
export function samplePoints(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  count: number,
  seed = 11,
): SampledPoint[] {
  const rand = mulberry32(seed)

  // Colour decides membership; a bounded grow into adjacent dark pixels then
  // recovers hair, beard and the neck line.
  //
  // Edge flood-fill was tried instead and is worse for this source: the sitter
  // is cropped, so the shoulders touch the frame border and seed the fill
  // inside the figure; and on smoothly shaded skin every neighbouring pixel
  // falls within tolerance, so the fill creeps through the face. Connectivity
  // is the right idea in principle and the wrong tool without a real matte.
  const { scores, lums } = scoreFrame(data)
  const mask = growIntoDark(scores, lums, width, height)

  let peak = 0
  for (const s of scores) if (s > peak) peak = s
  if (peak <= 0) return []

  // Contrast-stretch luminance across the subject, so particle density follows
  // the modelling of the face rather than its absolute exposure.
  let lo = Infinity
  let hi = -Infinity
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] <= 0) continue
    if (lums[i] < lo) lo = lums[i]
    if (lums[i] > hi) hi = lums[i]
  }
  const span = hi > lo ? hi - lo : 1

  const out: SampledPoint[] = []
  const maxTries = count * 400
  let tries = 0

  while (out.length < count && tries < maxTries) {
    tries++
    const px = Math.floor(rand() * width)
    const py = Math.floor(rand() * height)
    const i = py * width + px
    if (mask[i] <= 0) continue

    // Floored, so dark regions still carry particles: a face with holes where
    // the hair and eye sockets belong is worse than an even one.
    const shade = 0.35 + Math.min(1, Math.max(0, (lums[i] - lo) / span)) * 0.65
    if (rand() > shade) continue

    out.push({
      x: px / width - 0.5,
      y: 0.5 - py / height,
      weight: shade,
    })
  }
  return out
}

/**
 * Maps sampled points into world space, centred on their own centroid and
 * scaled to fill a target height.
 *
 * Auto-fitting rather than using fixed offsets means framing does not depend on
 * hand-tuned constants per photo: swap the source and the form still lands
 * centred at a usable size.
 */
export function pointsToBuffer(
  points: SampledPoint[],
  count: number,
  // Fitted to the camera frustum: at z=18 with a 42-degree field of view the
  // visible height is about 13.8 world units, so a taller figure overflows the
  // frame no matter how the photo is cropped.
  targetHeight = 8.6,
): Float32Array {
  const out = new Float32Array(count * 3)
  if (points.length === 0) return out

  // Trim outliers before fitting. A handful of stray warm pixels — a collar
  // highlight, a reflection — would otherwise stretch the bounding box and
  // push the subject off-centre. Percentiles are robust to exactly that.
  const xs = points.map((p) => p.x).sort((a, b) => a - b)
  const ys = points.map((p) => p.y).sort((a, b) => a - b)
  const pct = (arr: number[], q: number) =>
    arr[Math.min(arr.length - 1, Math.max(0, Math.round(q * (arr.length - 1))))]

  const minX = pct(xs, 0.02)
  const maxX = pct(xs, 0.98)
  const minY = pct(ys, 0.02)
  const maxY = pct(ys, 0.98)

  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const spanY = Math.max(maxY - minY, 1e-6)
  const scale = targetHeight / spanY

  for (let i = 0; i < count; i++) {
    const p = points[i % points.length]
    const o = i * 3
    out[o] = (p.x - cx) * scale
    out[o + 1] = (p.y - cy) * scale
    // A shallow depth shell keeps the form readable as a face rather than a
    // flat decal, without pretending to reconstruct real geometry.
    out[o + 2] = (p.weight - 0.5) * 2.4
  }
  return out
}

/** Browser-only: loads the photo and produces a portrait position buffer. */
export type Crop = { x: number; y: number; w: number; h: number }

/**
 * Head-and-shoulders crop of the supplied photo, in normalised units.
 * Excludes the forearm and jersey logo, which are warm enough to pass the mask
 * but are not part of the portrait.
 */
/**
 * Head and shoulders.
 *
 * Stops short of the full frame deliberately: the shirt runs edge to edge at
 * the bottom of the photograph, so including it renders a solid rectangle of
 * torso rather than a figure. The right margin is trimmed for the same reason —
 * a bright strip of background sits at the frame edge.
 */
export const DEFAULT_CROP: Crop = { x: 0.0, y: 0.12, w: 0.93, h: 0.64 }

export async function loadPortraitBuffer(
  src: string,
  count: number,
  sampleWidth = 240,
  crop: Crop = DEFAULT_CROP,
): Promise<Float32Array | null> {
  try {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = src
    await img.decode()

    const sx = crop.x * img.naturalWidth
    const sy = crop.y * img.naturalHeight
    const sw = crop.w * img.naturalWidth
    const sh = crop.h * img.naturalHeight

    const h = Math.round((sh / sw) * sampleWidth)
    const canvas = document.createElement('canvas')
    canvas.width = sampleWidth
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sampleWidth, h)

    const { data } = ctx.getImageData(0, 0, sampleWidth, h)
    const points = samplePoints(data, sampleWidth, h, count)
    if (points.length === 0) return null
    return pointsToBuffer(points, count)
  } catch {
    // A missing or unreadable photo is not an error: the procedural form is a
    // legitimate final answer, not a degraded placeholder.
    return null
  }
}
