# Interactive Engineering Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Sandeep Sinha's scroll-driven interactive engineering portfolio — sixteen acts carrying a visitor through `NOTHING → CODE → SYSTEM → BUILD → DEPLOY → LIVE`.

**Architecture:** A single Zustand scroll store acts as the timeline clock; both GSAP DOM choreography and React Three Fiber `useFrame` sample it, so they cannot drift. One persistent WebGL canvas carries acts 02–07 (particles lerp between target buffers and are never recreated, which is what makes the portrait→project transformation read as real). Six self-contained set pieces lazy-mount and dispose on exit. No backend — deploy logs are a scripted replay, so the site is a static export.

**Tech Stack:** Next.js (App Router) · TypeScript · Tailwind CSS · React Three Fiber + drei · GSAP + ScrollTrigger · Lenis · Zustand · Vitest · Playwright

**Spec:** `docs/superpowers/specs/2026-09-11-interactive-portfolio-design.md`

## Global Constraints

Every task's requirements implicitly include this section.

- **No backend.** `output: 'export'` in `next.config.ts`. No API routes, no server components requiring a runtime.
- **Monochrome only.** Nine-step ramp, `#0A0A0B` → `#F2F0ED`. No hue is permitted anywhere, including WebGL materials. Every color reads from `src/design/tokens.ts`; a raw hex outside that file is a defect.
- **State channels:** luminance, motion, inversion. Active = 100% luminance + 2.4s opacity breath. Idle = 40%. Failure = inversion only.
- **No component hardcodes copy, URLs, or log lines.** Everything reads `src/content/content.ts`. Placeholders marked `// TODO:ASSET`.
- **Nothing reads `window.scrollY` directly** except `src/scroll/store.ts`.
- **Parallax capped at ±6px** camera offset, damped.
- **Performance budget:** initial JS ≤ 250KB gzipped; 60fps desktop / 30fps mobile; particles 24k desktop → 6k mobile in ONE `InstancedMesh`; only the identity canvas exists at load.
- **Every act declares a static end-state** so `prefers-reduced-motion` renders a complete document, never empty sections.
- **Every act sets `data-act-state="complete"`** on its root when its end-state is reached. This is the Playwright contract — visual acts are verified through it.
- **Motion resolves before copy is legible**, never underneath it (spec §7).

---

## File Structure

| File | Responsibility |
|---|---|
| `src/design/tokens.ts` | The nine-step ramp, type scale, timing constants. Single source of color. |
| `src/scroll/store.ts` | Zustand store: `scrollY`, act range registry, progress math. |
| `src/scroll/progress.ts` | Pure functions: `actProgress`, `clamp01`. No React. |
| `src/scroll/LenisProvider.tsx` | Mounts Lenis, pipes scroll into the store, drives GSAP ticker. |
| `src/scroll/useActProgress.ts` | Hook: act id → `0→1`. Used by DOM and 3D alike. |
| `src/acts/registry.ts` | Ordered act array + chapter segment map. Single source of narrative order. |
| `src/acts/ActShell.tsx` | Registers an act's range, applies height, emits `data-act-state`. |
| `src/acts/NN-*/index.tsx` | One folder per act. |
| `src/three/identity/Canvas.tsx` | The persistent canvas (acts 02–07). |
| `src/three/identity/buffers.ts` | Target position buffers: scattered, lattice, portrait, shatter, project. |
| `src/three/identity/Particles.tsx` | The single `InstancedMesh` and its lerp. |
| `src/three/lib/useSceneLifecycle.ts` | Mount-near/dispose-on-exit contract for lazy scenes. |
| `src/three/lib/dispose.ts` | Recursive geometry/material/texture disposal. |
| `src/three/scenes/*.tsx` | Six lazy set pieces. |
| `src/ui/terminal/runtime.ts` | Pure, time-driven script runner. No React, no DOM. |
| `src/ui/terminal/Terminal.tsx` | Renders runtime state. Three mounts share it. |
| `src/ui/ChapterIndicator.tsx` | Derives current chapter from scroll + registry. |
| `src/ui/Cursor.tsx` | Global contextual cursor. |
| `src/ui/VideoTile.tsx` | §18 tile: poster, IntersectionObserver play/pause. |
| `src/content/content.ts` | All copy, links, assets, terminal scripts. |

---

## Task 1: Project scaffold and toolchain

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
- Test: `src/scroll/__tests__/smoke.test.ts`

**Interfaces:**
- Consumes: nothing (first task)
- Produces: a working `npm run dev`, `npm test`, `npm run build` producing `out/`

- [ ] **Step 1: Scaffold Next.js**

```bash
cd "D:/mycode/new project/portfolio"
npx create-next-app@latest . --typescript --tailwind --app --src-dir --import-alias "@/*" --no-eslint --yes
```

If it refuses because the directory is non-empty, that is expected — `docs/` and `.git/` exist. Pass `--yes` and let it write alongside them.

- [ ] **Step 2: Install runtime and test dependencies**

```bash
npm install three @react-three/fiber @react-three/drei zustand gsap lenis
npm install -D @types/three vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @playwright/test
npx playwright install chromium
```

- [ ] **Step 3: Configure static export**

`next.config.ts`:

```ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  reactStrictMode: true,
}

export default nextConfig
```

- [ ] **Step 4: Configure Vitest**

`vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{ts,tsx}'],
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
})
```

Add to `package.json` scripts:

```json
"test": "vitest run",
"test:watch": "vitest",
"e2e": "playwright test"
```

- [ ] **Step 5: Configure Playwright**

`playwright.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:3000' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
```

- [ ] **Step 6: Write a smoke test proving the harness runs**

`src/scroll/__tests__/smoke.test.ts`:

```ts
import { describe, it, expect } from 'vitest'

describe('test harness', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2)
  })
})
```

- [ ] **Step 7: Run the test**

Run: `npm test`
Expected: PASS, 1 test.

- [ ] **Step 8: Verify the production build produces a static export**

Run: `npm run build`
Expected: build succeeds and `out/index.html` exists. Confirm with `ls out/index.html`.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js with static export, Vitest and Playwright"
```

---

## Task 2: Design tokens

**Files:**
- Create: `src/design/tokens.ts`
- Test: `src/design/tokens.test.ts`
- Modify: `tailwind.config.ts`, `src/app/globals.css`

**Interfaces:**
- Consumes: nothing
- Produces: `RAMP` (readonly 9-tuple of hex strings), `ramp(step: 0..8): string`, `TIMING`, `TYPE`

- [ ] **Step 1: Write the failing test**

`src/design/tokens.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { RAMP, ramp, TIMING } from './tokens'

describe('design tokens', () => {
  it('has exactly nine ramp steps', () => {
    expect(RAMP).toHaveLength(9)
  })

  it('runs darkest to lightest', () => {
    expect(RAMP[0]).toBe('#0A0A0B')
    expect(RAMP[8]).toBe('#F2F0ED')
  })

  it('contains no saturated colour', () => {
    // every step must be near-neutral: max channel spread <= 8
    for (const hex of RAMP) {
      const r = parseInt(hex.slice(1, 3), 16)
      const g = parseInt(hex.slice(3, 5), 16)
      const b = parseInt(hex.slice(5, 7), 16)
      const spread = Math.max(r, g, b) - Math.min(r, g, b)
      expect(spread).toBeLessThanOrEqual(8)
    }
  })

  it('increases monotonically in luminance', () => {
    const lum = (hex: string) =>
      parseInt(hex.slice(1, 3), 16) * 0.2126 +
      parseInt(hex.slice(3, 5), 16) * 0.7152 +
      parseInt(hex.slice(5, 7), 16) * 0.0722
    for (let i = 1; i < RAMP.length; i++) {
      expect(lum(RAMP[i])).toBeGreaterThan(lum(RAMP[i - 1]))
    }
  })

  it('clamps out-of-range steps', () => {
    expect(ramp(-3 as never)).toBe(RAMP[0])
    expect(ramp(99 as never)).toBe(RAMP[8])
  })

  it('breathes on a 2.4s cycle', () => {
    expect(TIMING.breathMs).toBe(2400)
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/design/tokens.test.ts`
Expected: FAIL — cannot resolve `./tokens`.

- [ ] **Step 3: Implement the tokens**

`src/design/tokens.ts`:

```ts
/**
 * The single source of colour for the entire application — DOM and WebGL alike.
 * A raw hex literal anywhere else in src/ is a defect.
 *
 * Neutral by construction: the palette is monochrome, so depth is carried by
 * luminance and fog rather than hue.
 */
export const RAMP = [
  '#0A0A0B', // 0 — canvas
  '#141416', // 1 — raised surface
  '#1E1E21', // 2 — hairline, inactive border
  '#2C2C30', // 3 — disabled text
  '#4A4A50', // 4 — idle text (the 40% state)
  '#6E6E76', // 5 — secondary text
  '#9A9AA2', // 6 — body text
  '#C8C6C4', // 7 — emphasis
  '#F2F0ED', // 8 — active / live (the 100% state)
] as const

export type RampStep = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

export function ramp(step: RampStep): string {
  const i = Math.min(8, Math.max(0, Math.round(step)))
  return RAMP[i]
}

/** Named roles, so components express intent rather than an index. */
export const COLOR = {
  canvas: RAMP[0],
  surface: RAMP[1],
  hairline: RAMP[2],
  idle: RAMP[4],
  body: RAMP[6],
  active: RAMP[8],
} as const

export const TIMING = {
  /** Live-state opacity breath (spec §5). */
  breathMs: 2400,
  /** Success "room gets brighter" lift (spec §5). */
  successLiftMs: 400,
  /** Failure inversion jitter, in frames. */
  failJitterFrames: 2,
  /** Auto-retry delay after a failed deploy (spec §6). */
  autoRetryMs: 4000,
  /** Parallax cap in pixels (spec §5). */
  parallaxCapPx: 6,
} as const

export const TYPE = {
  mono: 'var(--font-mono)',
  grotesk: 'var(--font-grotesk)',
  serif: 'var(--font-serif)',
} as const
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/design/tokens.test.ts`
Expected: PASS, 6 tests.

- [ ] **Step 5: Wire the ramp into Tailwind**

`tailwind.config.ts` — replace the `theme.extend.colors` block:

```ts
import type { Config } from 'tailwindcss'
import { RAMP } from './src/design/tokens'

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ramp: Object.fromEntries(RAMP.map((hex, i) => [i, hex])),
      },
      fontFamily: {
        mono: ['var(--font-mono)', 'monospace'],
        grotesk: ['var(--font-grotesk)', 'sans-serif'],
        serif: ['var(--font-serif)', 'serif'],
      },
    },
  },
  plugins: [],
} satisfies Config
```

- [ ] **Step 6: Load the three type families and the grain**

`src/app/layout.tsx`:

```tsx
import type { Metadata } from 'next'
import { JetBrains_Mono, Inter_Tight, Instrument_Serif } from 'next/font/google'
import './globals.css'

const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })
const grotesk = Inter_Tight({ subsets: ['latin'], variable: '--font-grotesk' })
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--font-serif' })

export const metadata: Metadata = {
  title: 'Sandeep Sinha — Software Engineer',
  description: 'From nothing to code to system to build to deploy to live.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${mono.variable} ${grotesk.variable} ${serif.variable}`}>
      <body className="bg-ramp-0 text-ramp-6 antialiased">
        {children}
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  )
}
```

Append to `src/app/globals.css`:

```css
/* Film grain — monochrome flattens easily; grain restores physicality (spec §5). */
.grain {
  position: fixed;
  inset: 0;
  z-index: 9999;
  pointer-events: none;
  opacity: 0.035;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

- [ ] **Step 7: Run the full suite**

Run: `npm test`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: monochrome design tokens with ramp invariants under test"
```

---

## Task 3: Scroll progress math

Pure functions, no React, no DOM. This is the timeline clock's arithmetic and it is the one piece most likely to produce subtle misalignment across sixteen acts, so it gets tested exhaustively before anything consumes it.

**Files:**
- Create: `src/scroll/progress.ts`
- Test: `src/scroll/progress.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `type ActRange = { top: number; height: number }`
  - `clamp01(n: number): number`
  - `actProgress(scrollY: number, range: ActRange, viewportH: number): number`
  - `segmentAt(progress: number, segments: readonly { id: string; from: number }[]): string`

- [ ] **Step 1: Write the failing test**

`src/scroll/progress.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { clamp01, actProgress, segmentAt } from './progress'

const VH = 1000

describe('clamp01', () => {
  it('passes through values in range', () => {
    expect(clamp01(0.5)).toBe(0.5)
  })
  it('clamps below zero and above one', () => {
    expect(clamp01(-2)).toBe(0)
    expect(clamp01(9)).toBe(1)
  })
  it('treats NaN as zero rather than propagating it into a transform', () => {
    expect(clamp01(NaN)).toBe(0)
  })
})

describe('actProgress', () => {
  // An act spans [top, top + height]. It is "in play" from the moment its top
  // edge reaches the bottom of the viewport until its bottom edge leaves the
  // top of the viewport.
  const range = { top: 2000, height: 1000 }

  it('is 0 before the act enters the viewport', () => {
    expect(actProgress(0, range, VH)).toBe(0)
    expect(actProgress(999, range, VH)).toBe(0)
  })

  it('is 0 exactly as the top edge touches the viewport bottom', () => {
    expect(actProgress(1000, range, VH)).toBe(0)
  })

  it('is 1 once the bottom edge has left the viewport top', () => {
    expect(actProgress(3000, range, VH)).toBe(1)
    expect(actProgress(9999, range, VH)).toBe(1)
  })

  it('is 0.5 at the midpoint of the in-play span', () => {
    expect(actProgress(2000, range, VH)).toBeCloseTo(0.5, 5)
  })

  it('never returns NaN for a zero-height act', () => {
    expect(actProgress(1500, { top: 2000, height: 0 }, VH)).not.toBeNaN()
  })

  it('never returns NaN for a zero-height viewport (SSR / pre-measure)', () => {
    expect(actProgress(1500, range, 0)).not.toBeNaN()
  })

  it('increases monotonically across the span', () => {
    let prev = -1
    for (let y = 900; y <= 3100; y += 50) {
      const p = actProgress(y, range, VH)
      expect(p).toBeGreaterThanOrEqual(prev)
      prev = p
    }
  })
})

describe('segmentAt', () => {
  // Act 16 carries two chapters; segments let one act advance the indicator
  // partway through itself (spec §3, "Acts are not chapters").
  const segments = [
    { id: 'NOTES', from: 0 },
    { id: 'CONTACT', from: 0.55 },
  ] as const

  it('returns the first segment at the start', () => {
    expect(segmentAt(0, segments)).toBe('NOTES')
  })

  it('returns the first segment just below the threshold', () => {
    expect(segmentAt(0.549, segments)).toBe('NOTES')
  })

  it('switches exactly at the threshold', () => {
    expect(segmentAt(0.55, segments)).toBe('CONTACT')
  })

  it('returns the last segment at the end', () => {
    expect(segmentAt(1, segments)).toBe('CONTACT')
  })

  it('handles a single-segment act', () => {
    expect(segmentAt(0.7, [{ id: 'WORK', from: 0 }])).toBe('WORK')
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/scroll/progress.test.ts`
Expected: FAIL — cannot resolve `./progress`.

- [ ] **Step 3: Write the minimal implementation**

`src/scroll/progress.ts`:

```ts
export type ActRange = { top: number; height: number }

export function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0
  return n < 0 ? 0 : n > 1 ? 1 : n
}

/**
 * Normalised 0→1 position of an act within its in-play span.
 *
 * The span starts when the act's top edge reaches the viewport bottom and ends
 * when its bottom edge leaves the viewport top, so an act is "in play" for
 * exactly (height + viewportH) pixels of scroll.
 */
export function actProgress(scrollY: number, range: ActRange, viewportH: number): number {
  const start = range.top - viewportH
  const span = range.height + viewportH
  if (span <= 0) return 0
  return clamp01((scrollY - start) / span)
}

/** The active segment for a given progress, given ascending `from` thresholds. */
export function segmentAt(
  progress: number,
  segments: readonly { id: string; from: number }[],
): string {
  let active = segments[0].id
  for (const s of segments) {
    if (progress >= s.from) active = s.id
  }
  return active
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/scroll/progress.test.ts`
Expected: PASS, 16 tests.

- [ ] **Step 5: Commit**

```bash
git add src/scroll/progress.ts src/scroll/progress.test.ts
git commit -m "feat: scroll progress math with monotonicity and NaN guards"
```

---

## Task 4: Act registry and chapter map

**Files:**
- Create: `src/acts/registry.ts`
- Test: `src/acts/registry.test.ts`

**Interfaces:**
- Consumes: `segmentAt` from `@/scroll/progress`
- Produces:
  - `type ChapterSegment = { id: string; from: number }`
  - `type ActMeta = { id: string; order: number; heightVh: number; chapters: readonly ChapterSegment[] }`
  - `ACTS: readonly ActMeta[]` (16 entries, ordered)
  - `CHAPTER_LABELS: Record<string, { n: string; label: string }>`
  - `chapterFor(actId: string, progress: number): { n: string; label: string }`

- [ ] **Step 1: Write the failing test**

`src/acts/registry.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { ACTS, CHAPTER_LABELS, chapterFor } from './registry'

describe('act registry', () => {
  it('has sixteen acts', () => {
    expect(ACTS).toHaveLength(16)
  })

  it('is ordered without gaps', () => {
    ACTS.forEach((a, i) => expect(a.order).toBe(i + 1))
  })

  it('has unique ids', () => {
    expect(new Set(ACTS.map(a => a.id)).size).toBe(16)
  })

  it('gives every act a positive height', () => {
    for (const a of ACTS) expect(a.heightVh).toBeGreaterThan(0)
  })

  it('starts every act chapter list at progress 0', () => {
    for (const a of ACTS) expect(a.chapters[0].from).toBe(0)
  })

  it('references only known chapter labels', () => {
    for (const a of ACTS) {
      for (const c of a.chapters) expect(CHAPTER_LABELS[c.id]).toBeDefined()
    }
  })

  it('covers all nine chapters exactly once in order', () => {
    const seen: string[] = []
    for (const a of ACTS) {
      for (const c of a.chapters) if (!seen.includes(c.id)) seen.push(c.id)
    }
    expect(seen).toEqual([
      'IDENTITY', 'EXPERIENCE', 'WORK', 'SYSTEM',
      'BUILD', 'DEPLOY', 'STACK', 'NOTES', 'CONTACT',
    ])
  })
})

describe('chapterFor', () => {
  it('maps the opening acts to chapter 01', () => {
    expect(chapterFor('01-identity', 0)).toEqual({ n: '01', label: 'IDENTITY' })
    expect(chapterFor('05-shatter', 0.9)).toEqual({ n: '01', label: 'IDENTITY' })
  })

  it('maps the deploy act to chapter 06', () => {
    expect(chapterFor('13-deploy', 0.4)).toEqual({ n: '06', label: 'DEPLOY' })
  })

  it('advances the indicator partway through the final act', () => {
    expect(chapterFor('16-notes-contact', 0.2).label).toBe('NOTES')
    expect(chapterFor('16-notes-contact', 0.8).label).toBe('CONTACT')
  })

  it('falls back to chapter 01 for an unknown act rather than throwing', () => {
    expect(chapterFor('does-not-exist', 0).n).toBe('01')
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/registry.test.ts`
Expected: FAIL — cannot resolve `./registry`.

- [ ] **Step 3: Write the implementation**

`src/acts/registry.ts`:

```ts
import { segmentAt } from '@/scroll/progress'

export type ChapterSegment = { id: string; from: number }

export type ActMeta = {
  id: string
  order: number
  /** Scroll length of the act, in viewport heights. Tuned in Task 30. */
  heightVh: number
  chapters: readonly ChapterSegment[]
}

export const CHAPTER_LABELS: Record<string, { n: string; label: string }> = {
  IDENTITY:   { n: '01', label: 'IDENTITY' },
  EXPERIENCE: { n: '02', label: 'EXPERIENCE' },
  WORK:       { n: '03', label: 'WORK' },
  SYSTEM:     { n: '04', label: 'SYSTEM' },
  BUILD:      { n: '05', label: 'BUILD' },
  DEPLOY:     { n: '06', label: 'DEPLOY' },
  STACK:      { n: '07', label: 'STACK' },
  NOTES:      { n: '08', label: 'NOTES' },
  CONTACT:    { n: '09', label: 'CONTACT' },
}

const one = (id: string): readonly ChapterSegment[] => [{ id, from: 0 }]

/**
 * The ordered realisation of source spec §2 / §42. Reordering the narrative is
 * an edit to this array; no JSX moves.
 */
export const ACTS: readonly ActMeta[] = [
  { id: '01-identity',       order: 1,  heightVh: 100, chapters: one('IDENTITY') },
  { id: '02-initialization', order: 2,  heightVh: 150, chapters: one('IDENTITY') },
  { id: '03-data',           order: 3,  heightVh: 250, chapters: one('IDENTITY') },
  { id: '04-portrait',       order: 4,  heightVh: 250, chapters: one('IDENTITY') },
  { id: '05-shatter',        order: 5,  heightVh: 200, chapters: one('IDENTITY') },
  { id: '06-experience',     order: 6,  heightVh: 300, chapters: one('EXPERIENCE') },
  { id: '07-projects',       order: 7,  heightVh: 350, chapters: one('WORK') },
  { id: '08-under-the-hood', order: 8,  heightVh: 400, chapters: one('SYSTEM') },
  { id: '09-database',       order: 9,  heightVh: 250, chapters: one('SYSTEM') },
  { id: '10-rag',            order: 10, heightVh: 300, chapters: one('SYSTEM') },
  { id: '11-git',            order: 11, heightVh: 250, chapters: one('BUILD') },
  { id: '12-build-log',      order: 12, heightVh: 200, chapters: one('BUILD') },
  { id: '13-deploy',         order: 13, heightVh: 450, chapters: one('DEPLOY') },
  { id: '14-machine',        order: 14, heightVh: 300, chapters: one('STACK') },
  { id: '15-tech-field',     order: 15, heightVh: 250, chapters: one('STACK') },
  {
    id: '16-notes-contact',
    order: 16,
    heightVh: 300,
    // Source §32 and §35 are one continuous 2D sequence with a chapter
    // boundary inside it, so this act carries two segments.
    chapters: [
      { id: 'NOTES', from: 0 },
      { id: 'CONTACT', from: 0.55 },
    ],
  },
]

const BY_ID = new Map(ACTS.map(a => [a.id, a]))

export function chapterFor(actId: string, progress: number) {
  const act = BY_ID.get(actId)
  if (!act) return CHAPTER_LABELS.IDENTITY
  return CHAPTER_LABELS[segmentAt(progress, act.chapters)]
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/registry.test.ts`
Expected: PASS, 11 tests.

- [ ] **Step 5: Commit**

```bash
git add src/acts/registry.ts src/acts/registry.test.ts
git commit -m "feat: act registry with nine-chapter map over sixteen acts"
```

---

## Task 5: Scroll store and Lenis provider

**Files:**
- Create: `src/scroll/store.ts`, `src/scroll/LenisProvider.tsx`, `src/scroll/useActProgress.ts`
- Test: `src/scroll/store.test.ts`

**Interfaces:**
- Consumes: `actProgress`, `ActRange` from `@/scroll/progress`
- Produces:
  - `useScrollStore` — Zustand store with `{ scrollY, viewportH, ranges, setScrollY, setViewportH, registerAct, unregisterAct }`
  - `getActProgress(actId: string): number` — non-reactive read, for `useFrame`
  - `useActProgress(actId: string): number` — reactive hook, for DOM

- [ ] **Step 1: Write the failing test**

`src/scroll/store.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { useScrollStore, getActProgress } from './store'

const reset = () =>
  useScrollStore.setState({ scrollY: 0, viewportH: 1000, ranges: {} })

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
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/scroll/store.test.ts`
Expected: FAIL — cannot resolve `./store`.

- [ ] **Step 3: Implement the store**

`src/scroll/store.ts`:

```ts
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
      const { [id]: _drop, ...rest } = s.ranges
      return { ranges: rest }
    }),
}))

/**
 * Non-reactive progress read. Use inside useFrame — subscribing a 3D scene to
 * the store would re-render it every scroll event, which is exactly the cost
 * the persistent canvas exists to avoid.
 */
export function getActProgress(actId: string): number {
  const { scrollY, viewportH, ranges } = useScrollStore.getState()
  const range = ranges[actId]
  if (!range) return 0
  return actProgress(scrollY, range, viewportH)
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/scroll/store.test.ts`
Expected: PASS, 6 tests.

- [ ] **Step 5: Implement the reactive hook**

`src/scroll/useActProgress.ts`:

```ts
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
```

- [ ] **Step 6: Implement the Lenis provider**

`src/scroll/LenisProvider.tsx`:

```tsx
'use client'
import { useEffect } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useScrollStore } from './store'

gsap.registerPlugin(ScrollTrigger)

export function LenisProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const setScrollY = useScrollStore.getState().setScrollY
    const setViewportH = useScrollStore.getState().setViewportH

    setViewportH(window.innerHeight)
    const onResize = () => {
      setViewportH(window.innerHeight)
      ScrollTrigger.refresh()
    }
    window.addEventListener('resize', onResize)

    // Reduced motion gets native scrolling — smooth-scroll easing is itself
    // motion, and the spec forbids animating for its own sake.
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
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return <>{children}</>
}
```

- [ ] **Step 7: Run the full suite**

Run: `npm test`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/scroll/
git commit -m "feat: scroll store as timeline clock, Lenis wired to one GSAP ticker"
```

---

## Task 6: ActShell — the act mounting contract

**Files:**
- Create: `src/acts/ActShell.tsx`
- Test: `src/acts/ActShell.test.tsx`

**Interfaces:**
- Consumes: `useScrollStore` from `@/scroll/store`, `ACTS` from `@/acts/registry`
- Produces: `<ActShell actId={string} className?={string} complete?={boolean}>` — registers the act's measured range on mount, unregisters on unmount, renders `data-act` and `data-act-state`

- [ ] **Step 1: Write the failing test**

`src/acts/ActShell.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { ActShell } from './ActShell'
import { useScrollStore } from '@/scroll/store'

beforeEach(() => {
  cleanup()
  useScrollStore.setState({ scrollY: 0, viewportH: 1000, ranges: {} })
})

describe('ActShell', () => {
  it('registers its act on mount', () => {
    render(<ActShell actId="07-projects">hi</ActShell>)
    expect(useScrollStore.getState().ranges['07-projects']).toBeDefined()
  })

  it('unregisters on unmount so a lazy act leaves no phantom range', () => {
    const { unmount } = render(<ActShell actId="07-projects">hi</ActShell>)
    unmount()
    expect(useScrollStore.getState().ranges['07-projects']).toBeUndefined()
  })

  it('exposes the act id for Playwright', () => {
    const { container } = render(<ActShell actId="07-projects">hi</ActShell>)
    expect(container.querySelector('[data-act="07-projects"]')).not.toBeNull()
  })

  it('reports pending state by default', () => {
    const { container } = render(<ActShell actId="07-projects">hi</ActShell>)
    expect(
      container.querySelector('[data-act="07-projects"]')?.getAttribute('data-act-state'),
    ).toBe('pending')
  })

  it('reports complete when the end-state is reached', () => {
    const { container } = render(
      <ActShell actId="07-projects" complete>hi</ActShell>,
    )
    expect(
      container.querySelector('[data-act="07-projects"]')?.getAttribute('data-act-state'),
    ).toBe('complete')
  })

  it('renders its children', () => {
    const { getByText } = render(<ActShell actId="07-projects">payload</ActShell>)
    expect(getByText('payload')).toBeTruthy()
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/ActShell.test.tsx`
Expected: FAIL — cannot resolve `./ActShell`.

- [ ] **Step 3: Write the implementation**

`src/acts/ActShell.tsx`:

```tsx
'use client'
import { useEffect, useRef } from 'react'
import { useScrollStore } from '@/scroll/store'
import { ACTS } from './registry'

type Props = {
  actId: string
  className?: string
  /** True once the act has reached its declared static end-state (spec §9). */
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

    const measure = () => {
      const top = el.offsetTop
      registerAct(actId, top, el.offsetHeight)
    }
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
      data-act={actId}
      data-act-state={complete ? 'complete' : 'pending'}
      style={{ minHeight: `${meta?.heightVh ?? 100}vh` }}
      className={`relative w-full ${className}`}
    >
      {children}
    </section>
  )
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/ActShell.test.tsx`
Expected: PASS, 6 tests.

`ResizeObserver` does not exist in jsdom. If the test fails with `ResizeObserver is not defined`, add this to the top of the test file (not to source):

```ts
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never
```

- [ ] **Step 5: Commit**

```bash
git add src/acts/ActShell.tsx src/acts/ActShell.test.tsx
git commit -m "feat: ActShell registers act ranges and publishes test contract"
```

---

## Task 7: Terminal script runtime

Pure and time-driven — no React, no DOM, no timers of its own. The caller advances it by a delta. That makes the entire deploy sequence, including the scripted failure and retry, testable without a browser.

**Files:**
- Create: `src/ui/terminal/runtime.ts`
- Test: `src/ui/terminal/runtime.test.ts`

**Interfaces:**
- Consumes: `TIMING` from `@/design/tokens`
- Produces:
  - `type Step` (the six variants)
  - `type Line = { text: string; kind: 'cmd' | 'out' | 'ok' | 'fail' | 'progress'; pct?: number }`
  - `type RunnerState = { lines: Line[]; done: boolean; awaiting: string | null; failed: boolean }`
  - `createRunner(script: readonly Step[]): Runner`
  - `Runner = { advance(dtMs: number): RunnerState; submit(value: string): void; retry(): void; reset(): void; state(): RunnerState }`

- [ ] **Step 1: Write the failing test**

`src/ui/terminal/runtime.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { createRunner, type Step } from './runtime'

const simple: Step[] = [
  { t: 'cmd', text: '$ npm install' },
  { t: 'out', lines: ['Resolving dependencies...'] },
  { t: 'ok', text: '428 packages installed' },
]

/** Advance in 16ms frames until done or the budget is exhausted. */
const runToEnd = (r: ReturnType<typeof createRunner>, budgetMs = 60_000) => {
  let t = 0
  while (t < budgetMs && !r.state().done && !r.state().awaiting) {
    r.advance(16)
    t += 16
  }
  return r.state()
}

describe('terminal runtime', () => {
  it('starts empty and not done', () => {
    const r = createRunner(simple)
    expect(r.state().lines).toEqual([])
    expect(r.state().done).toBe(false)
  })

  it('emits the command line first', () => {
    const r = createRunner(simple)
    r.advance(16)
    expect(r.state().lines[0]).toMatchObject({ kind: 'cmd', text: '$ npm install' })
  })

  it('emits every line in order and finishes', () => {
    const s = runToEnd(createRunner(simple))
    expect(s.done).toBe(true)
    expect(s.lines.map(l => l.kind)).toEqual(['cmd', 'out', 'ok'])
  })

  it('is deterministic — identical deltas produce identical output', () => {
    const a = runToEnd(createRunner(simple))
    const b = runToEnd(createRunner(simple))
    expect(a.lines).toEqual(b.lines)
  })

  it('holds for the duration of a wait step', () => {
    const r = createRunner([{ t: 'wait', ms: 500 }, { t: 'ok', text: 'done' }])
    r.advance(100)
    expect(r.state().lines).toHaveLength(0)
    r.advance(500)
    expect(r.state().lines).toHaveLength(1)
  })

  it('reports progress percentage while a progress step runs', () => {
    const r = createRunner([{ t: 'progress', label: 'Uploading', ms: 1000 }])
    r.advance(500)
    const line = r.state().lines.at(-1)!
    expect(line.kind).toBe('progress')
    expect(line.pct).toBeGreaterThan(0.3)
    expect(line.pct).toBeLessThan(0.7)
  })

  it('reaches exactly 100% and completes a progress step', () => {
    const r = createRunner([{ t: 'progress', label: 'Uploading', ms: 1000 }])
    const s = runToEnd(r)
    expect(s.lines.at(-1)!.pct).toBe(1)
    expect(s.done).toBe(true)
  })

  it('stops at a fail step and marks the run failed', () => {
    const r = createRunner([
      { t: 'cmd', text: '$ npm run build' },
      { t: 'fail', text: 'BUILD FAILED' },
      { t: 'ok', text: 'never reached' },
    ])
    const s = runToEnd(r)
    expect(s.failed).toBe(true)
    expect(s.done).toBe(false)
    expect(s.lines.map(l => l.text)).not.toContain('never reached')
  })

  it('continues past the failure on retry', () => {
    const r = createRunner([
      { t: 'fail', text: 'BUILD FAILED' },
      { t: 'ok', text: 'recovered' },
    ])
    runToEnd(r)
    expect(r.state().failed).toBe(true)
    r.retry()
    expect(r.state().failed).toBe(false)
    const s = runToEnd(r)
    expect(s.done).toBe(true)
    expect(s.lines.map(l => l.text)).toContain('recovered')
  })

  it('blocks on a prompt step until submit is called', () => {
    const r = createRunner([
      { t: 'prompt', field: 'NAME' },
      { t: 'ok', text: 'MESSAGE TRANSMITTED' },
    ])
    runToEnd(r)
    expect(r.state().awaiting).toBe('NAME')
    expect(r.state().done).toBe(false)
    r.submit('Sandeep')
    expect(r.state().awaiting).toBeNull()
    const s = runToEnd(r)
    expect(s.done).toBe(true)
  })

  it('echoes the submitted value into the transcript', () => {
    const r = createRunner([{ t: 'prompt', field: 'NAME' }])
    runToEnd(r)
    r.submit('Sandeep')
    expect(r.state().lines.some(l => l.text.includes('Sandeep'))).toBe(true)
  })

  it('resets to an empty transcript', () => {
    const r = createRunner(simple)
    runToEnd(r)
    r.reset()
    expect(r.state()).toMatchObject({ lines: [], done: false, failed: false, awaiting: null })
  })

  it('handles an empty script by completing immediately', () => {
    const r = createRunner([])
    r.advance(16)
    expect(r.state().done).toBe(true)
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/ui/terminal/runtime.test.ts`
Expected: FAIL — cannot resolve `./runtime`.

- [ ] **Step 3: Write the implementation**

`src/ui/terminal/runtime.ts`:

```ts
export type Step =
  | { t: 'cmd'; text: string }
  | { t: 'out'; lines: string[]; speed?: number }
  | { t: 'progress'; label: string; ms: number }
  | { t: 'ok'; text: string }
  | { t: 'fail'; text: string }
  | { t: 'wait'; ms: number }
  | { t: 'prompt'; field: string }

export type Line = {
  text: string
  kind: 'cmd' | 'out' | 'ok' | 'fail' | 'progress'
  pct?: number
}

export type RunnerState = {
  lines: Line[]
  done: boolean
  /** Field name the runner is blocked on, or null. */
  awaiting: string | null
  failed: boolean
}

export type Runner = {
  advance(dtMs: number): RunnerState
  submit(value: string): void
  retry(): void
  reset(): void
  state(): RunnerState
}

/** Default dwell per emitted output line, in ms. */
const LINE_MS = 220
/** Dwell after a command line before its output begins. */
const CMD_MS = 320

/**
 * A deterministic, caller-driven script runner.
 *
 * It owns no timers: the caller advances it by a delta, which is what lets the
 * deploy terminal be stepped by scroll position while the contact terminal is
 * stepped by a rAF loop, from one implementation.
 */
export function createRunner(script: readonly Step[]): Runner {
  let idx = 0
  let elapsed = 0
  let lines: Line[] = []
  let awaiting: string | null = null
  let failed = false
  let done = script.length === 0

  const state = (): RunnerState => ({ lines: [...lines], done, awaiting, failed })

  const finishStep = () => {
    idx += 1
    elapsed = 0
    if (idx >= script.length) done = true
  }

  /** Per-step emission counters for multi-line `out` steps. */
  let emittedCounts: Record<number, number> = {}

  function advance(dtMs: number): RunnerState {
    if (done || failed || awaiting !== null) return state()
    elapsed += dtMs

    // A single advance may cross several short steps, so loop until the budget
    // for this frame is spent or the runner blocks.
    for (;;) {
      if (done || failed || awaiting !== null) break
      const step = script[idx]
      if (!step) {
        done = true
        break
      }

      switch (step.t) {
        case 'cmd': {
          if (elapsed >= CMD_MS) {
            lines.push({ kind: 'cmd', text: step.text })
            finishStep()
            continue
          }
          return state()
        }
        case 'out': {
          const per = step.speed ?? LINE_MS
          const shown = Math.min(step.lines.length, Math.floor(elapsed / per))
          // Emit any newly-due lines for this step.
          const emittedForStep = emittedCounts[idx] ?? 0
          if (shown > emittedForStep) {
            for (let i = emittedForStep; i < shown; i++) {
              lines.push({ kind: 'out', text: step.lines[i] })
            }
            emittedCounts[idx] = shown
          }
          if (shown >= step.lines.length) {
            finishStep()
            continue
          }
          return state()
        }
        case 'progress': {
          const pct = step.ms <= 0 ? 1 : Math.min(1, elapsed / step.ms)
          const last = lines.at(-1)
          if (last && last.kind === 'progress' && last.text === step.label) {
            last.pct = pct
          } else {
            lines.push({ kind: 'progress', text: step.label, pct })
          }
          if (pct >= 1) {
            finishStep()
            continue
          }
          return state()
        }
        case 'ok': {
          if (elapsed >= LINE_MS) {
            lines.push({ kind: 'ok', text: step.text })
            finishStep()
            continue
          }
          return state()
        }
        case 'fail': {
          if (elapsed >= LINE_MS) {
            lines.push({ kind: 'fail', text: step.text })
            failed = true
          }
          return state()
        }
        case 'wait': {
          if (elapsed >= step.ms) {
            finishStep()
            continue
          }
          return state()
        }
        case 'prompt': {
          awaiting = step.field
          return state()
        }
      }
    }
    return state()
  }

  function submit(value: string) {
    if (awaiting === null) return
    lines.push({ kind: 'cmd', text: `${awaiting} > ${value}` })
    awaiting = null
    finishStep()
  }

  /** Clears the failure and resumes at the step after the one that failed. */
  function retry() {
    if (!failed) return
    failed = false
    finishStep()
  }

  function reset() {
    idx = 0
    elapsed = 0
    lines = []
    awaiting = null
    failed = false
    done = script.length === 0
    emittedCounts = {}
  }

  return { advance, submit, retry, reset, state }
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/ui/terminal/runtime.test.ts`
Expected: PASS, 13 tests.

- [ ] **Step 5: Commit**

```bash
git add src/ui/terminal/runtime.ts src/ui/terminal/runtime.test.ts
git commit -m "feat: deterministic terminal runtime with failure, retry and prompt states"
```

---

## Task 8: Scene lifecycle and disposal

**Files:**
- Create: `src/three/lib/dispose.ts`, `src/three/lib/useSceneLifecycle.ts`
- Test: `src/three/lib/dispose.test.ts`

**Interfaces:**
- Consumes: `three`
- Produces:
  - `disposeObject(root: THREE.Object3D): { geometries: number; materials: number; textures: number }`
  - `useSceneLifecycle(actId: string): { mounted: boolean; ref: RefObject<HTMLDivElement> }`

- [ ] **Step 1: Write the failing test**

`src/three/lib/dispose.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { disposeObject } from './dispose'

const makeMesh = () =>
  new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())

describe('disposeObject', () => {
  it('disposes a single mesh', () => {
    const counts = disposeObject(makeMesh())
    expect(counts.geometries).toBe(1)
    expect(counts.materials).toBe(1)
  })

  it('walks nested children', () => {
    const root = new THREE.Group()
    const a = makeMesh()
    const b = makeMesh()
    a.add(b)
    root.add(a)
    const counts = disposeObject(root)
    expect(counts.geometries).toBe(2)
    expect(counts.materials).toBe(2)
  })

  it('handles a material array without double counting', () => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), [
      new THREE.MeshBasicMaterial(),
      new THREE.MeshBasicMaterial(),
    ])
    expect(disposeObject(mesh).materials).toBe(2)
  })

  it('disposes textures attached to materials', () => {
    const mat = new THREE.MeshBasicMaterial({ map: new THREE.Texture() })
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), mat)
    expect(disposeObject(mesh).textures).toBe(1)
  })

  it('does not throw on an empty group', () => {
    expect(() => disposeObject(new THREE.Group())).not.toThrow()
  })

  it('is idempotent — a second pass disposes nothing new', () => {
    const mesh = makeMesh()
    disposeObject(mesh)
    expect(disposeObject(mesh).geometries).toBe(0)
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/three/lib/dispose.test.ts`
Expected: FAIL — cannot resolve `./dispose`.

- [ ] **Step 3: Write the implementation**

`src/three/lib/dispose.ts`:

```ts
import * as THREE from 'three'

const DISPOSED = Symbol('disposed')
type Marked = { [DISPOSED]?: true }

/**
 * Recursively releases GPU resources held by a subtree.
 *
 * Lazy scenes unmount as the visitor scrolls past; without this the WebGL
 * context accumulates buffers until the browser drops it. The Playwright suite
 * asserts the live context count does not climb across a full scroll.
 */
export function disposeObject(root: THREE.Object3D) {
  let geometries = 0
  let materials = 0
  let textures = 0

  const disposeMaterial = (m: THREE.Material) => {
    const marked = m as THREE.Material & Marked
    if (marked[DISPOSED]) return
    for (const value of Object.values(m)) {
      if (value instanceof THREE.Texture) {
        const t = value as THREE.Texture & Marked
        if (!t[DISPOSED]) {
          t.dispose()
          t[DISPOSED] = true
          textures++
        }
      }
    }
    m.dispose()
    marked[DISPOSED] = true
    materials++
  }

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh & Marked
    if (mesh.geometry) {
      const g = mesh.geometry as THREE.BufferGeometry & Marked
      if (!g[DISPOSED]) {
        g.dispose()
        g[DISPOSED] = true
        geometries++
      }
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      mats.forEach(disposeMaterial)
    }
  })

  return { geometries, materials, textures }
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/three/lib/dispose.test.ts`
Expected: PASS, 6 tests.

- [ ] **Step 5: Implement the lifecycle hook**

`src/three/lib/useSceneLifecycle.ts`:

```tsx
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
```

- [ ] **Step 6: Run the full suite**

Run: `npm test`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/three/lib/
git commit -m "feat: recursive GPU disposal and lazy scene lifecycle contract"
```

---

## Task 9: Content configuration

Every string, URL, and log line in the application lives here. Swapping in the real portrait, six clips, and live project URLs must never require touching a component.

**Files:**
- Create: `src/content/content.ts`, `src/content/types.ts`
- Test: `src/content/content.test.ts`

**Interfaces:**
- Consumes: `Step` from `@/ui/terminal/runtime`
- Produces: `identity`, `experience`, `projects`, `stack`, `fieldNotes`, `links`, `buildLog`, `scripts`, `healthStatus`

- [ ] **Step 1: Write the failing test**

`src/content/content.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { identity, experience, projects, stack, fieldNotes, links, buildLog, scripts } from './content'

describe('content', () => {
  it('names the subject', () => {
    expect(identity.name).toBe('SANDEEP SINHA')
    expect(identity.role).toBe('SOFTWARE ENGINEER')
  })

  it('carries at least one experience entry with required fields', () => {
    expect(experience.length).toBeGreaterThan(0)
    for (const e of experience) {
      expect(e.company).toBeTruthy()
      expect(e.role).toBeTruthy()
      expect(e.duration).toBeTruthy()
      expect(e.tech.length).toBeGreaterThan(0)
    }
  })

  it('carries exactly the two case-study projects from the spec', () => {
    expect(projects).toHaveLength(2)
    expect(projects[0].name).toBe('MULTILANGUAGE SYSTEM')
    expect(projects[1].name).toBe('AI RESUME ANALYZER')
  })

  it('gives every project a non-empty tech list and pipeline', () => {
    for (const p of projects) {
      expect(p.tech.length).toBeGreaterThan(0)
      expect(p.pipeline.length).toBeGreaterThan(0)
    }
  })

  it('carries six build-log tiles in spec order', () => {
    expect(buildLog).toHaveLength(6)
    expect(buildLog.map(b => b.label)).toEqual([
      'TERMINAL', 'DOCKER', 'API', 'DATABASE', 'AI / RAG', 'CI/CD',
    ])
  })

  it('gives every build-log tile a poster so nothing downloads eagerly', () => {
    for (const b of buildLog) expect(b.poster).toBeTruthy()
  })

  it('carries a deploy script that fails before it succeeds', () => {
    const kinds = scripts.deploy.map(s => s.t)
    const failAt = kinds.indexOf('fail')
    const lastOk = kinds.lastIndexOf('ok')
    expect(failAt).toBeGreaterThan(-1)
    expect(lastOk).toBeGreaterThan(failAt)
  })

  it('ends the deploy script with the online state', () => {
    expect(scripts.deploy.at(-1)).toMatchObject({ t: 'ok' })
  })

  it('carries a contact script that prompts for name, email and message', () => {
    const fields = scripts.contact
      .filter(s => s.t === 'prompt')
      .map(s => (s as { field: string }).field)
    expect(fields).toEqual(['NAME', 'EMAIL', 'MESSAGE'])
  })

  it('describes every easter-egg command', () => {
    const cmds = scripts.eggCommands
    for (const key of Object.keys(cmds)) expect(cmds[key].description).toBeTruthy()
    expect(Object.keys(cmds)).toContain('projects')
  })

  it('carries the four required links', () => {
    for (const k of ['github', 'linkedin', 'medium', 'email'] as const) {
      expect(links[k]).toBeTruthy()
    }
  })

  it('numbers field notes with padded ordinals', () => {
    expect(fieldNotes.length).toBeGreaterThan(0)
    fieldNotes.forEach((n, i) => expect(n.n).toBe(String(i + 1).padStart(2, '0')))
  })

  it('carries a technology stack', () => {
    expect(stack.length).toBeGreaterThanOrEqual(8)
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/content/content.test.ts`
Expected: FAIL — cannot resolve `./content`.

- [ ] **Step 3: Write the types**

`src/content/types.ts`:

```ts
export type Experience = {
  n: string
  company: string
  role: string
  duration: string
  summary: string
  responsibilities: string[]
  tech: string[]
}

export type Project = {
  n: string
  name: string
  positioning: string
  tech: string[]
  /** Stage labels shown in the case study, e.g. Resume -> Analysis -> ... */
  pipeline: string[]
  liveUrl: string | null
  sourceUrl: string | null
}

export type BuildLogTile = {
  label: string
  webm: string | null
  mp4: string | null
  poster: string
}

export type FieldNote = { n: string; title: string; url: string | null }

export type HealthRow = { label: string; status: 'ONLINE' | 'DEGRADED' | 'OFFLINE' }
```

- [ ] **Step 4: Write the content**

`src/content/content.ts`:

```ts
import type { Step } from '@/ui/terminal/runtime'
import type { BuildLogTile, Experience, FieldNote, HealthRow, Project } from './types'

export const identity = {
  name: 'SANDEEP SINHA',
  role: 'SOFTWARE ENGINEER',
  scrollPrompt: 'SCROLL TO INITIALIZE',
  closing: "LET'S BUILD SOMETHING.",
  /** TODO:ASSET - a real portrait enables alpha sampling in act 04. */
  portrait: null as string | null,
  /** Figures that fly in during act 03 (source section 5). */
  figures: ['03 EXPERIENCE', '10+ PROJECTS', '9.0'],
  keywords: ['AI', 'React', 'Docker', 'C++', 'RAG', 'Node.js', 'n8n', 'MongoDB'],
}

export const experience: Experience[] = [
  {
    n: '01',
    company: 'MODICARE',
    role: 'IT INTERN',
    duration: '2026 -> PRESENT',
    summary: 'Building AI-assisted internal tooling and automation across the stack.',
    responsibilities: [
      'Designed and shipped retrieval-augmented workflows over internal documents.',
      'Automated recurring operational processes with n8n.',
      'Built and maintained full-stack internal applications.',
    ],
    tech: ['AI', 'AUTOMATION', 'RAG', 'FULL STACK', 'n8n'],
  },
  // TODO:ASSET - add prior roles as they are confirmed.
]

export const projects: Project[] = [
  {
    n: '01',
    name: 'MULTILANGUAGE SYSTEM',
    positioning:
      'A multilingual localization platform with dynamic language switching, administration, authentication, APIs and cloud-based assets.',
    tech: ['React', 'Node.js', 'Express', 'MongoDB', 'JWT', 'REST API', 'Cloudinary', 'Docker'],
    pipeline: ['LOCALE', 'ADMIN', 'API', 'AUTH', 'ASSETS'],
    liveUrl: null, // TODO:ASSET
    sourceUrl: null, // TODO:ASSET
  },
  {
    n: '02',
    name: 'AI RESUME ANALYZER',
    positioning: 'An AI-powered resume analysis and improvement application.',
    tech: ['React', 'Node.js', 'LLM', 'RAG', 'Vector Search'],
    pipeline: ['RESUME', 'ANALYSIS', 'SKILLS', 'ATS / ROLE MATCHING', 'RECOMMENDATIONS'],
    liveUrl: null, // TODO:ASSET
    sourceUrl: null, // TODO:ASSET
  },
]

export const stack = [
  'React', 'Next.js', 'TypeScript', 'Node.js', 'Express', 'Python',
  'MongoDB', 'PostgreSQL', 'Docker', 'AWS', 'n8n', 'RAG',
]

export const fieldNotes: FieldNote[] = [
  { n: '01', title: 'Understanding RAG Systems', url: null },
  { n: '02', title: 'Building AI-powered applications', url: null },
  { n: '03', title: 'Backend Architecture', url: null },
  { n: '04', title: 'What I Learned Building Production Systems', url: null },
]

export const links = {
  github: 'https://github.com/', // TODO:ASSET
  linkedin: 'https://linkedin.com/in/', // TODO:ASSET
  medium: 'https://medium.com/', // TODO:ASSET
  email: 'mailto:hello@example.com', // TODO:ASSET
}

export const buildLog: BuildLogTile[] = (
  ['TERMINAL', 'DOCKER', 'API', 'DATABASE', 'AI / RAG', 'CI/CD'] as const
).map((label) => ({
  label,
  webm: null, // TODO:ASSET - 3-8s clip
  mp4: null, // TODO:ASSET
  poster: '/posters/placeholder.svg',
}))

export const healthStatus: HealthRow[] = [
  { label: 'APPLICATION', status: 'ONLINE' },
  { label: 'API', status: 'ONLINE' },
  { label: 'DATABASE', status: 'ONLINE' },
]

/**
 * The deploy sequence fails once and succeeds on retry (spec section 6).
 * Deliberate: it satisfies source section 21 genuinely, is truer to engineering
 * than a flawless build, and makes the section 22 payoff earned.
 */
const deploy: Step[] = [
  { t: 'cmd', text: '$ cd multilanguage-system' },
  { t: 'cmd', text: '$ npm install' },
  { t: 'out', lines: ['Resolving dependencies...', 'Downloading packages...', 'Installing...'] },
  { t: 'ok', text: '428 packages installed' },
  { t: 'cmd', text: '$ npm run build' },
  { t: 'out', lines: ['vite building for production...'] },
  { t: 'fail', text: 'BUILD FAILED - Module not found: ./locale/registry' },
  { t: 'cmd', text: '$ npm run build' },
  { t: 'out', lines: ['vite building for production...', 'modules transformed', 'assets generated'] },
  { t: 'ok', text: 'build completed' },
  { t: 'cmd', text: '$ docker compose up -d' },
  { t: 'out', lines: ['[+] Running 3/3', '  frontend', '  backend', '  database'] },
  { t: 'cmd', text: '$ deploy' },
  { t: 'progress', label: 'Uploading build', ms: 1400 },
  { t: 'out', lines: ['Building container...', 'Starting services...', 'Health check...'] },
  { t: 'ok', text: 'DEPLOYMENT SUCCESSFUL' },
  { t: 'ok', text: 'HEALTH CHECK PASSED' },
  { t: 'ok', text: 'APPLICATION ONLINE' },
]

const contact: Step[] = [
  { t: 'cmd', text: '$ contact sandeep' },
  { t: 'prompt', field: 'NAME' },
  { t: 'prompt', field: 'EMAIL' },
  { t: 'prompt', field: 'MESSAGE' },
  { t: 'cmd', text: '$ send' },
  { t: 'ok', text: 'MESSAGE TRANSMITTED' },
]

export const scripts = {
  deploy,
  contact,
  eggCommands: {
    help: { description: 'List available commands' },
    projects: { description: 'View projects' },
    experience: { description: 'View experience' },
    stack: { description: 'View technology stack' },
    github: { description: 'Open GitHub' },
    contact: { description: 'Contact Sandeep' },
  } as Record<string, { description: string }>,
}
```

- [ ] **Step 5: Add the placeholder poster**

`public/posters/placeholder.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360">
  <rect width="640" height="360" fill="#141416"/>
  <rect x="0.5" y="0.5" width="639" height="359" fill="none" stroke="#1E1E21"/>
  <text x="320" y="188" font-family="monospace" font-size="13" fill="#4A4A50" text-anchor="middle">NO CLIP</text>
</svg>
```

- [ ] **Step 6: Run the tests and make sure they pass**

Run: `npx vitest run src/content/content.test.ts`
Expected: PASS, 13 tests.

- [ ] **Step 7: Commit**

```bash
git add src/content/ public/posters/
git commit -m "feat: central content config with deploy script that fails before succeeding"
```

---

## Task 10: Identity particle buffers

The five target position buffers acts 02-07 lerp between. Pure math, fully testable without a GPU.

**Files:**
- Create: `src/three/identity/buffers.ts`
- Test: `src/three/identity/buffers.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `PHASES: readonly ['scattered','lattice','portrait','shatter','project']`
  - `type Phase = (typeof PHASES)[number]`
  - `PARTICLE_COUNT: { desktop: 24000; mobile: 6000 }`
  - `buildBuffer(phase: Phase, count: number, seed?: number): Float32Array` — length `count * 3`

- [ ] **Step 1: Write the failing test**

`src/three/identity/buffers.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { buildBuffer, PARTICLE_COUNT, PHASES } from './buffers'

const COUNT = 500

describe('particle buffers', () => {
  it('declares the desktop and mobile budgets from the spec', () => {
    expect(PARTICLE_COUNT.desktop).toBe(24000)
    expect(PARTICLE_COUNT.mobile).toBe(6000)
  })

  it('produces xyz triples for every phase', () => {
    for (const phase of PHASES) {
      expect(buildBuffer(phase, COUNT).length).toBe(COUNT * 3)
    }
  })

  it('is deterministic for a given seed', () => {
    expect(Array.from(buildBuffer('scattered', COUNT, 42)))
      .toEqual(Array.from(buildBuffer('scattered', COUNT, 42)))
  })

  it('differs between seeds', () => {
    expect(Array.from(buildBuffer('scattered', COUNT, 1)))
      .not.toEqual(Array.from(buildBuffer('scattered', COUNT, 2)))
  })

  it('emits no NaN for any phase', () => {
    for (const phase of PHASES) {
      for (const v of buildBuffer(phase, COUNT)) expect(Number.isNaN(v)).toBe(false)
    }
  })

  it('keeps every phase inside the camera frustum bounds', () => {
    for (const phase of PHASES) {
      for (const v of buildBuffer(phase, COUNT)) expect(Math.abs(v)).toBeLessThanOrEqual(30)
    }
  })

  it('makes the project phase a flat plane, since it becomes the project face', () => {
    const buf = buildBuffer('project', COUNT)
    for (let i = 2; i < buf.length; i += 3) expect(Math.abs(buf[i])).toBeLessThan(0.5)
  })

  it('spreads the shatter phase wider than the portrait it comes from', () => {
    const spread = (b: Float32Array) => {
      let max = 0
      for (const v of b) max = Math.max(max, Math.abs(v))
      return max
    }
    expect(spread(buildBuffer('shatter', COUNT)))
      .toBeGreaterThan(spread(buildBuffer('portrait', COUNT)))
  })

  it('handles a count of zero without throwing', () => {
    expect(buildBuffer('lattice', 0).length).toBe(0)
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/three/identity/buffers.test.ts`
Expected: FAIL — cannot resolve `./buffers`.

- [ ] **Step 3: Write the implementation**

`src/three/identity/buffers.ts`:

```ts
export const PHASES = ['scattered', 'lattice', 'portrait', 'shatter', 'project'] as const
export type Phase = (typeof PHASES)[number]

/** Spec section 7 performance budget. One InstancedMesh, never per-particle meshes. */
export const PARTICLE_COUNT = { desktop: 24000, mobile: 6000 } as const

/** Deterministic PRNG - buffers must be reproducible so tests can assert them. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function portraitPoint(rand: () => number, i: number, count: number) {
  const t = i / Math.max(count, 1)
  const ang = rand() * Math.PI * 2
  if (t < 0.62) {
    const r = 3.1 * Math.sqrt(rand())
    return { x: Math.cos(ang) * r * 0.78, y: Math.sin(ang) * r + 1.9, z: (rand() - 0.5) * 2.2 }
  }
  const r = 5.6 * Math.sqrt(rand())
  return {
    x: Math.cos(ang) * r,
    y: -Math.abs(Math.sin(ang) * r) * 0.62 - 2.4,
    z: (rand() - 0.5) * 2.2,
  }
}

/**
 * Target positions for one narrative phase.
 *
 * Particles are never created or destroyed between phases - the InstancedMesh
 * lerps from whichever buffer it currently holds toward the next, which is what
 * makes the portrait breaking into project particles read as one continuous
 * object rather than a crossfade (spec section 4).
 */
export function buildBuffer(phase: Phase, count: number, seed = 7): Float32Array {
  const out = new Float32Array(count * 3)
  const rand = mulberry32(seed)

  for (let i = 0; i < count; i++) {
    const o = i * 3
    switch (phase) {
      case 'scattered': {
        // A loose cloud with no structure - the state before initialization.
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
        // A head-and-shoulders silhouette in polar form. With no photo supplied
        // this procedural form IS the final answer, not a degraded placeholder -
        // source section 6 prefers stylised geometry over a literal avatar.
        const p = portraitPoint(rand, i, count)
        out[o] = p.x
        out[o + 1] = p.y
        out[o + 2] = p.z
        break
      }
      case 'shatter': {
        // The portrait blown outward along its own radius.
        const p = portraitPoint(rand, i, count)
        const mag = 1.9 + rand() * 1.4
        out[o] = p.x * mag
        out[o + 1] = p.y * mag
        out[o + 2] = p.z * mag + (rand() - 0.5) * 6
        break
      }
      case 'project': {
        // A flat screen-plane grid that becomes the 3D project face (spec
        // section 4, "Code -> Reality"). Z is held near zero so it reads as a
        // surface rather than a cloud.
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
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/three/identity/buffers.test.ts`
Expected: PASS, 9 tests.

- [ ] **Step 5: Commit**

```bash
git add src/three/identity/
git commit -m "feat: deterministic particle target buffers for the five identity phases"
```

---

## Task 11: Phase resolver and persistent canvas

**Files:**
- Create: `src/three/identity/phase.ts`, `src/three/identity/Particles.tsx`, `src/three/identity/IdentityCanvas.tsx`
- Test: `src/three/identity/phase.test.ts`

**Interfaces:**
- Consumes: `buildBuffer`, `PARTICLE_COUNT`, `PHASES`, `Phase` from `./buffers`; `clamp01`, `actProgress` from `@/scroll/progress`; `useScrollStore` from `@/scroll/store`; `RAMP`, `TIMING` from `@/design/tokens`
- Produces:
  - `LEGS: { act: string; from: Phase; to: Phase }[]`
  - `blendFor(progresses: Record<string, number>): { from: Phase; to: Phase; mix: number }`
  - `<Particles count={number} />`
  - `<IdentityCanvas />`

- [ ] **Step 1: Write the failing test**

`src/three/identity/phase.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { blendFor } from './phase'

describe('blendFor', () => {
  it('sits on scattered before anything has scrolled', () => {
    expect(blendFor({})).toEqual({ from: 'scattered', to: 'scattered', mix: 0 })
  })

  it('blends scattered toward lattice through act 02', () => {
    const b = blendFor({ '02-initialization': 0.5 })
    expect(b.from).toBe('scattered')
    expect(b.to).toBe('lattice')
    expect(b.mix).toBeCloseTo(0.5, 5)
  })

  it('blends lattice toward portrait through act 04', () => {
    const b = blendFor({ '02-initialization': 1, '03-data': 1, '04-portrait': 0.25 })
    expect(b.from).toBe('lattice')
    expect(b.to).toBe('portrait')
    expect(b.mix).toBeCloseTo(0.25, 5)
  })

  it('blends portrait toward shatter through act 05', () => {
    const b = blendFor({
      '02-initialization': 1, '03-data': 1, '04-portrait': 1, '05-shatter': 0.6,
    })
    expect(b.from).toBe('portrait')
    expect(b.to).toBe('shatter')
    expect(b.mix).toBeCloseTo(0.6, 5)
  })

  it('resolves to the project plane by the end of act 07', () => {
    const b = blendFor({
      '02-initialization': 1, '03-data': 1, '04-portrait': 1,
      '05-shatter': 1, '07-projects': 1,
    })
    expect(b.to).toBe('project')
    expect(b.mix).toBe(1)
  })

  it('never produces a mix outside 0..1', () => {
    for (const p of [-5, 0, 0.5, 1, 99]) {
      const b = blendFor({ '04-portrait': p })
      expect(b.mix).toBeGreaterThanOrEqual(0)
      expect(b.mix).toBeLessThanOrEqual(1)
    }
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/three/identity/phase.test.ts`
Expected: FAIL — cannot resolve `./phase`.

- [ ] **Step 3: Write the phase resolver**

`src/three/identity/phase.ts`:

```ts
import { clamp01 } from '@/scroll/progress'
import type { Phase } from './buffers'

/** Each leg of the chain: which act drives it, and what it blends between. */
export const LEGS: { act: string; from: Phase; to: Phase }[] = [
  { act: '02-initialization', from: 'scattered', to: 'lattice' },
  { act: '03-data', from: 'lattice', to: 'lattice' },
  { act: '04-portrait', from: 'lattice', to: 'portrait' },
  { act: '05-shatter', from: 'portrait', to: 'shatter' },
  { act: '07-projects', from: 'shatter', to: 'project' },
]

/**
 * Resolves the current pair of buffers and the mix between them from act
 * progress. The last leg with progress > 0 wins, so the chain advances
 * monotonically with scroll and never snaps backward.
 */
export function blendFor(progresses: Record<string, number>) {
  let active: { from: Phase; to: Phase; mix: number } = {
    from: 'scattered',
    to: 'scattered',
    mix: 0,
  }
  for (const leg of LEGS) {
    const p = clamp01(progresses[leg.act] ?? 0)
    if (p > 0) active = { from: leg.from, to: leg.to, mix: p }
  }
  return active
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/three/identity/phase.test.ts`
Expected: PASS, 6 tests.

- [ ] **Step 5: Write the particle mesh**

`src/three/identity/Particles.tsx`:

```tsx
'use client'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { buildBuffer, PHASES, type Phase } from './buffers'
import { blendFor, LEGS } from './phase'
import { useScrollStore } from '@/scroll/store'
import { actProgress } from '@/scroll/progress'
import { RAMP, TIMING } from '@/design/tokens'

const dummy = new THREE.Object3D()

export function Particles({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null)

  // All five buffers are built once. They are plain Float32Arrays, not GPU
  // resources, so holding all five costs a few MB of RAM and zero VRAM.
  const buffers = useMemo(() => {
    const map = {} as Record<Phase, Float32Array>
    for (const p of PHASES) map[p] = buildBuffer(p, count)
    return map
  }, [count])

  /** Live positions, damped toward the blend target each frame. */
  const current = useMemo(() => buildBuffer('scattered', count), [count])

  useFrame((state, dt) => {
    const m = mesh.current
    if (!m) return

    // Read the store without subscribing - subscribing would re-render the
    // scene on every scroll event, which is the cost this canvas exists to avoid.
    const { scrollY, viewportH, ranges } = useScrollStore.getState()
    const progresses: Record<string, number> = {}
    for (const leg of LEGS) {
      const r = ranges[leg.act]
      progresses[leg.act] = r ? actProgress(scrollY, r, viewportH) : 0
    }

    const { from, to, mix } = blendFor(progresses)
    const a = buffers[from]
    const b = buffers[to]

    // Damped follow rather than a hard set, so scroll jitter never reads as
    // particle jitter. k=6 is fast enough to still feel locked to the scroll.
    const k = 1 - Math.exp(-6 * dt)

    for (let i = 0; i < count; i++) {
      const o = i * 3
      const tx = a[o] + (b[o] - a[o]) * mix
      const ty = a[o + 1] + (b[o + 1] - a[o + 1]) * mix
      const tz = a[o + 2] + (b[o + 2] - a[o + 2]) * mix

      current[o] += (tx - current[o]) * k
      current[o + 1] += (ty - current[o + 1]) * k
      current[o + 2] += (tz - current[o + 2]) * k

      dummy.position.set(current[o], current[o + 1], current[o + 2])
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true

    // Parallax, capped at the spec's +/-6px equivalent in world units.
    const cap = TIMING.parallaxCapPx / 100
    state.camera.position.x += (state.pointer.x * cap - state.camera.position.x) * k
    state.camera.position.y += (state.pointer.y * cap - state.camera.position.y) * k
    state.camera.lookAt(0, 0, 0)
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[0.022, 6, 6]} />
      <meshBasicMaterial color={RAMP[7]} toneMapped={false} />
    </instancedMesh>
  )
}
```

- [ ] **Step 6: Write the canvas wrapper**

`src/three/identity/IdentityCanvas.tsx`:

```tsx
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
```

- [ ] **Step 7: Run the full suite**

Run: `npm test`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/three/identity/
git commit -m "feat: persistent identity canvas with damped phase blending"
```

---

## Task 12: Page assembly, chapter indicator, and Act 01

The first task that produces something a person can look at. It wires the clock, the canvas, and the chapter indicator together, then renders the deliberately-empty opening screen.

**Files:**
- Create: `src/ui/ChapterIndicator.tsx`, `src/acts/01-identity/index.tsx`, `src/acts/index.tsx`
- Modify: `src/app/page.tsx`
- Test: `src/ui/ChapterIndicator.test.tsx`, `e2e/journey.spec.ts`

**Interfaces:**
- Consumes: `ACTS`, `chapterFor` from `@/acts/registry`; `useScrollStore` from `@/scroll/store`; `actProgress` from `@/scroll/progress`; `identity` from `@/content/content`; `ActShell`, `IdentityCanvas`, `LenisProvider`
- Produces: `<ChapterIndicator />`, `<Act01Identity />`, `<Acts />`

- [ ] **Step 1: Write the failing test**

`src/ui/ChapterIndicator.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { ChapterIndicator } from './ChapterIndicator'
import { useScrollStore } from '@/scroll/store'

beforeEach(() => {
  cleanup()
  useScrollStore.setState({ scrollY: 0, viewportH: 1000, ranges: {} })
})

describe('ChapterIndicator', () => {
  it('shows the first chapter before any act has registered', () => {
    const { container } = render(<ChapterIndicator />)
    expect(container.textContent).toContain('01')
    expect(container.textContent).toContain('IDENTITY')
  })

  it('shows the total chapter count, not the act count', () => {
    const { container } = render(<ChapterIndicator />)
    expect(container.textContent).toContain('09')
  })

  it('advances to the chapter of the act currently in view', () => {
    useScrollStore.setState({
      scrollY: 5000,
      viewportH: 1000,
      ranges: { '13-deploy': { top: 5000, height: 2000 } },
    })
    const { container } = render(<ChapterIndicator />)
    expect(container.textContent).toContain('DEPLOY')
  })

  it('picks the act nearest the viewport centre when two overlap', () => {
    useScrollStore.setState({
      scrollY: 5000,
      viewportH: 1000,
      ranges: {
        '12-build-log': { top: 1000, height: 1000 },
        '13-deploy': { top: 5000, height: 2000 },
      },
    })
    const { container } = render(<ChapterIndicator />)
    expect(container.textContent).toContain('DEPLOY')
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/ui/ChapterIndicator.test.tsx`
Expected: FAIL — cannot resolve `./ChapterIndicator`.

- [ ] **Step 3: Write the chapter indicator**

`src/ui/ChapterIndicator.tsx`:

```tsx
'use client'
import { useScrollStore } from '@/scroll/store'
import { actProgress } from '@/scroll/progress'
import { ACTS, CHAPTER_LABELS, chapterFor } from '@/acts/registry'

const TOTAL = String(Object.keys(CHAPTER_LABELS).length).padStart(2, '0')

/**
 * Source section 31. Derives from the registry rather than hardcoding "01 / 09",
 * and advances on chapter change rather than act change, since several acts
 * share a chapter.
 */
export function ChapterIndicator() {
  const chapter = useScrollStore((s) => {
    const centre = s.scrollY + s.viewportH / 2
    let best: { id: string; p: number; distance: number } | null = null

    for (const act of ACTS) {
      const range = s.ranges[act.id]
      if (!range) continue
      const actCentre = range.top + range.height / 2
      const distance = Math.abs(actCentre - centre)
      if (!best || distance < best.distance) {
        best = { id: act.id, p: actProgress(s.scrollY, range, s.viewportH), distance }
      }
    }
    return best ? chapterFor(best.id, best.p) : CHAPTER_LABELS.IDENTITY
  })

  return (
    <div
      className="pointer-events-none fixed bottom-6 right-6 z-50 font-mono text-[11px] tracking-[0.18em] text-ramp-5"
      data-chapter={chapter.label}
    >
      <span className="text-ramp-8">{chapter.n}</span>
      <span className="mx-2 text-ramp-3">/</span>
      <span>{TOTAL}</span>
      <span className="ml-4 text-ramp-6">{chapter.label}</span>
    </div>
  )
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/ui/ChapterIndicator.test.tsx`
Expected: PASS, 4 tests.

- [ ] **Step 5: Write Act 01**

`src/acts/01-identity/index.tsx`:

```tsx
'use client'
import { useEffect, useState } from 'react'
import { ActShell } from '@/acts/ActShell'
import { identity } from '@/content/content'

/**
 * Source section 3. Deliberately calm and almost empty: no animation runs on
 * load, and the first scroll is what wakes the site up.
 */
export function Act01Identity() {
  const [ready, setReady] = useState(false)
  // The single concession to motion here is a one-shot fade so the screen does
  // not flash in. It completes in under a second and never repeats.
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <ActShell actId="01-identity" complete={ready}>
      <div className="sticky top-0 flex h-screen flex-col items-center justify-center">
        <div
          className={`flex flex-col items-center transition-opacity duration-700 ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <h1 className="font-grotesk text-[clamp(2rem,7vw,5.5rem)] font-medium tracking-[-0.03em] text-ramp-8">
            {identity.name}
          </h1>
          <p className="mt-4 font-mono text-[11px] tracking-[0.32em] text-ramp-5">
            {identity.role}
          </p>
        </div>

        <p className="absolute bottom-24 font-mono text-[11px] tracking-[0.22em] text-ramp-4">
          {identity.scrollPrompt}
          <span className="ml-2 inline-block animate-[breathe_2.4s_ease-in-out_infinite]">
            &darr;
          </span>
        </p>
      </div>
    </ActShell>
  )
}
```

Append to `src/app/globals.css`:

```css
/* The live-state breath (spec section 5). Reserved for active elements. */
@keyframes breathe {
  0%, 100% { opacity: 0.35; }
  50%      { opacity: 1; }
}
```

- [ ] **Step 6: Assemble the page**

`src/acts/index.tsx`:

```tsx
'use client'
import { Act01Identity } from './01-identity'

/**
 * The narrative, in order. Acts are appended here as they are built; the
 * registry in registry.ts remains the authority on order and chapter mapping.
 */
export function Acts() {
  return (
    <>
      <Act01Identity />
    </>
  )
}
```

`src/app/page.tsx`:

```tsx
import { LenisProvider } from '@/scroll/LenisProvider'
import { IdentityCanvas } from '@/three/identity/IdentityCanvas'
import { ChapterIndicator } from '@/ui/ChapterIndicator'
import { Acts } from '@/acts'

export default function Page() {
  return (
    <LenisProvider>
      <IdentityCanvas />
      <main className="relative z-10">
        <Acts />
      </main>
      <ChapterIndicator />
    </LenisProvider>
  )
}
```

- [ ] **Step 7: Write the end-to-end journey test**

`e2e/journey.spec.ts`:

```ts
import { test, expect } from '@playwright/test'

test('opening screen renders calm and complete', async ({ page }) => {
  await page.goto('/')
  const act = page.locator('[data-act="01-identity"]')
  await expect(act).toHaveAttribute('data-act-state', 'complete')
  await expect(page.getByText('SANDEEP SINHA')).toBeVisible()
  await expect(page.getByText('SCROLL TO INITIALIZE')).toBeVisible()
})

test('chapter indicator starts at the first chapter', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-chapter]')).toHaveAttribute('data-chapter', 'IDENTITY')
})

test('page does not scroll horizontally at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
})
```

- [ ] **Step 8: Run the E2E suite**

Run: `npm run e2e`
Expected: PASS, 3 tests.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: page assembly, chapter indicator and the opening identity screen"
```

---

## Task 13: Act 02 — Initialization

**Files:**
- Create: `src/acts/02-initialization/index.tsx`
- Modify: `src/acts/index.tsx`
- Test: `src/acts/02-initialization/bar.test.ts`, `e2e/journey.spec.ts`

**Interfaces:**
- Consumes: `useActProgress`, `ActShell`
- Produces: `<Act02Initialization />`, `barFor(progress: number): { blocks: string; pct: number; label: string }`

- [ ] **Step 1: Write the failing test**

`src/acts/02-initialization/bar.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { barFor } from './bar'

describe('barFor', () => {
  it('renders ten cells', () => {
    expect(barFor(0).blocks).toHaveLength(10)
    expect(barFor(1).blocks).toHaveLength(10)
  })

  it('is empty at the start', () => {
    expect(barFor(0).blocks).toBe('----------')
    expect(barFor(0).pct).toBe(0)
  })

  it('is full at the end', () => {
    expect(barFor(1).blocks).toBe('##########')
    expect(barFor(1).pct).toBe(100)
  })

  it('fills proportionally', () => {
    expect(barFor(0.5).blocks).toBe('#####-----')
    expect(barFor(0.5).pct).toBe(50)
  })

  it('walks the four labels from the source spec', () => {
    expect(barFor(0.1).label).toBe('Loading identity...')
    expect(barFor(0.45).label).toBe('Loading experience...')
    expect(barFor(0.75).label).toBe('Loading projects...')
    expect(barFor(1).label).toBe('SYSTEM READY.')
  })

  it('clamps out-of-range progress', () => {
    expect(barFor(-1).pct).toBe(0)
    expect(barFor(9).pct).toBe(100)
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/02-initialization/bar.test.ts`
Expected: FAIL — cannot resolve `./bar`.

- [ ] **Step 3: Write the bar logic**

`src/acts/02-initialization/bar.ts`:

```ts
import { clamp01 } from '@/scroll/progress'

const CELLS = 10

/**
 * Source section 4. A visual transition, not a loading screen - the site is
 * already interactive, and this completes as fast as the visitor scrolls.
 */
export function barFor(progress: number) {
  const p = clamp01(progress)
  const filled = Math.round(p * CELLS)
  const label =
    p >= 1 ? 'SYSTEM READY.'
    : p >= 0.66 ? 'Loading projects...'
    : p >= 0.33 ? 'Loading experience...'
    : 'Loading identity...'

  return {
    blocks: '#'.repeat(filled) + '-'.repeat(CELLS - filled),
    pct: Math.round(p * 100),
    label,
  }
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/02-initialization/bar.test.ts`
Expected: PASS, 6 tests.

- [ ] **Step 5: Write the act**

`src/acts/02-initialization/index.tsx`:

```tsx
'use client'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { barFor } from './bar'

export function Act02Initialization() {
  const p = useActProgress('02-initialization')
  const bar = barFor(p)
  const done = p >= 1

  return (
    <ActShell actId="02-initialization" complete={done}>
      <div className="sticky top-0 flex h-screen items-center justify-center">
        <div className="w-[min(90vw,32rem)] font-mono text-[12px] leading-[2]">
          <p className="tracking-[0.22em] text-ramp-6">INITIALIZING PORTFOLIO...</p>

          <p className="mt-6 text-ramp-8" data-testid="init-bar">
            <span className="text-ramp-3">[</span>
            {bar.blocks}
            <span className="text-ramp-3">]</span>
            <span className="ml-4 tabular-nums">{bar.pct}%</span>
          </p>

          <p className={`mt-6 tracking-[0.14em] ${done ? 'text-ramp-8' : 'text-ramp-4'}`}>
            {bar.label}
          </p>
        </div>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 6: Register it**

In `src/acts/index.tsx`, import `Act02Initialization` and render it directly after `<Act01Identity />`.

- [ ] **Step 7: Add the E2E assertion**

Append to `e2e/journey.spec.ts`:

```ts
test('initialization reaches system ready', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-act="02-initialization"]').scrollIntoViewIfNeeded()
  await page.mouse.wheel(0, 2500)
  await expect(page.locator('[data-act="02-initialization"]'))
    .toHaveAttribute('data-act-state', 'complete', { timeout: 10_000 })
  await expect(page.getByText('SYSTEM READY.')).toBeVisible()
})
```

- [ ] **Step 8: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: act 02 initialization sequence driven by scroll progress"
```

---

## Task 14: Act 03 — Data formation

**Files:**
- Create: `src/acts/03-data/index.tsx`, `src/acts/03-data/layout.ts`
- Modify: `src/acts/index.tsx`
- Test: `src/acts/03-data/layout.test.ts`

**Interfaces:**
- Consumes: `identity` from `@/content/content`; `useActProgress`; `ActShell`
- Produces: `<Act03Data />`, `placements(labels: string[]): Placement[]` where `Placement = { label: string; from: 'left'|'right'|'top'|'bottom'; x: number; y: number; depth: number }`

- [ ] **Step 1: Write the failing test**

`src/acts/03-data/layout.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { placements } from './layout'

const LABELS = ['AI', 'React', 'Docker', 'RAG', 'Node.js', 'C++', 'n8n', 'MongoDB']

describe('placements', () => {
  it('returns one placement per label', () => {
    expect(placements(LABELS)).toHaveLength(LABELS.length)
  })

  it('is deterministic, so every element has a deliberate final position', () => {
    expect(placements(LABELS)).toEqual(placements(LABELS))
  })

  it('uses all four entry directions', () => {
    const dirs = new Set(placements(LABELS).map(p => p.from))
    expect(dirs).toEqual(new Set(['left', 'right', 'top', 'bottom']))
  })

  it('keeps final positions inside the viewport with a margin', () => {
    for (const p of placements(LABELS)) {
      expect(p.x).toBeGreaterThanOrEqual(6)
      expect(p.x).toBeLessThanOrEqual(94)
      expect(p.y).toBeGreaterThanOrEqual(8)
      expect(p.y).toBeLessThanOrEqual(92)
    }
  })

  it('varies depth so elements do not sit on one plane', () => {
    const depths = new Set(placements(LABELS).map(p => p.depth))
    expect(depths.size).toBeGreaterThan(1)
  })

  it('never places two labels at an identical position', () => {
    const seen = new Set(placements(LABELS).map(p => `${p.x},${p.y}`))
    expect(seen.size).toBe(LABELS.length)
  })

  it('handles an empty label list', () => {
    expect(placements([])).toEqual([])
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/03-data/layout.test.ts`
Expected: FAIL — cannot resolve `./layout`.

- [ ] **Step 3: Write the layout**

`src/acts/03-data/layout.ts`:

```ts
export type Placement = {
  label: string
  from: 'left' | 'right' | 'top' | 'bottom'
  /** Final position, in viewport percent. */
  x: number
  y: number
  /** Parallax depth multiplier; higher moves further. */
  depth: number
}

const DIRS = ['left', 'right', 'top', 'bottom'] as const

/**
 * Source section 5: elements enter from different directions but every one has
 * a deliberate final position. Positions are derived from the index rather than
 * randomised, so the composition is reproducible and can be art-directed.
 */
export function placements(labels: string[]): Placement[] {
  const n = labels.length
  return labels.map((label, i) => {
    // Golden-angle distribution avoids the clustering a naive grid produces
    // while remaining fully deterministic.
    const a = i * 2.399963
    const r = 0.28 + 0.5 * Math.sqrt((i + 0.5) / Math.max(n, 1))
    return {
      label,
      from: DIRS[i % 4],
      x: Math.round((50 + Math.cos(a) * r * 42) * 100) / 100,
      y: Math.round((50 + Math.sin(a) * r * 38) * 100) / 100,
      depth: 0.4 + ((i * 7) % 5) * 0.18,
    }
  })
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/03-data/layout.test.ts`
Expected: PASS, 7 tests.

- [ ] **Step 5: Write the act**

`src/acts/03-data/index.tsx`:

```tsx
'use client'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { identity } from '@/content/content'
import { placements } from './layout'

const OFFSCREEN: Record<string, [number, number]> = {
  left: [-60, 0], right: [60, 0], top: [0, -50], bottom: [0, 50],
}

export function Act03Data() {
  const p = useActProgress('03-data')
  const items = placements([...identity.keywords, ...identity.figures])

  return (
    <ActShell actId="03-data" complete={p >= 0.98}>
      <div className="sticky top-0 h-screen overflow-hidden">
        {items.map((item) => {
          const [ox, oy] = OFFSCREEN[item.from]
          // Elements travel from offscreen to their deliberate final position.
          // Depth scales the distance so the field reads as volumetric.
          const t = Math.min(1, p * (0.6 + item.depth * 0.7))
          const dx = ox * (1 - t) * item.depth
          const dy = oy * (1 - t) * item.depth
          const isFigure = identity.figures.includes(item.label)

          return (
            <span
              key={item.label}
              className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap ${
                isFigure
                  ? 'font-grotesk text-[clamp(1.1rem,2.6vw,2.2rem)] text-ramp-7'
                  : 'font-mono text-[11px] tracking-[0.2em] text-ramp-5'
              }`}
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: `translate(calc(-50% + ${dx}vw), calc(-50% + ${dy}vh))`,
                opacity: Math.min(1, t * 1.6),
              }}
            >
              {item.label}
            </span>
          )
        })}
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 6: Register it**

In `src/acts/index.tsx`, render `<Act03Data />` after `<Act02Initialization />`.

- [ ] **Step 7: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: act 03 data formation with deterministic deliberate placements"
```

---

## Task 15: Acts 04 and 05 — Portrait and shatter

These two are one deliverable: the portrait only means something if it breaks apart, and a reviewer could not sensibly accept one without the other. The particle work is already done in Task 11 — these acts supply the DOM layer and drive the phase chain.

**Files:**
- Create: `src/acts/04-portrait/index.tsx`, `src/acts/05-shatter/index.tsx`
- Modify: `src/acts/index.tsx`
- Test: `e2e/journey.spec.ts`

**Interfaces:**
- Consumes: `useActProgress`, `ActShell`, `identity`
- Produces: `<Act04Portrait />`, `<Act05Shatter />`

- [ ] **Step 1: Write the failing test**

Append to `e2e/journey.spec.ts`:

```ts
test('portrait assembles then breaks into work', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-act="04-portrait"]').scrollIntoViewIfNeeded()
  await expect(page.locator('[data-act="04-portrait"]'))
    .toHaveAttribute('data-act-state', 'complete', { timeout: 10_000 })

  await page.locator('[data-act="05-shatter"]').scrollIntoViewIfNeeded()
  await expect(page.locator('[data-act="05-shatter"]'))
    .toHaveAttribute('data-act-state', 'complete', { timeout: 10_000 })
  await expect(page.getByText('PERSON', { exact: false })).toBeVisible()
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx playwright test e2e/journey.spec.ts -g "portrait assembles"`
Expected: FAIL — no element matching `[data-act="04-portrait"]`.

- [ ] **Step 3: Write Act 04**

`src/acts/04-portrait/index.tsx`:

```tsx
'use client'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'

/**
 * Source section 6. The particles themselves are driven by the persistent
 * canvas; this act supplies the caption and reserves the scroll length the
 * assembly needs. The portrait is revealed gradually, never immediately.
 */
export function Act04Portrait() {
  const p = useActProgress('04-portrait')
  // The caption resolves only once the form has assembled - motion must not run
  // underneath text that is meant to be read (spec section 7).
  const captionIn = Math.max(0, (p - 0.68) / 0.32)

  return (
    <ActShell actId="04-portrait" complete={p >= 0.98}>
      <div className="sticky top-0 flex h-screen items-end justify-center pb-20">
        <p
          className="max-w-[34rem] px-6 text-center font-mono text-[11px] leading-[2.2] tracking-[0.18em] text-ramp-5"
          style={{ opacity: captionIn }}
        >
          THE ENGINEER IS CONSTRUCTED FROM THE THINGS HE BUILDS
        </p>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 4: Write Act 05**

`src/acts/05-shatter/index.tsx`:

```tsx
'use client'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'

/**
 * Source section 7. The transition means Person -> Work, so the label states it
 * once the particles have dispersed rather than decorating the dispersal.
 */
export function Act05Shatter() {
  const p = useActProgress('05-shatter')
  const labelIn = Math.max(0, (p - 0.55) / 0.45)

  return (
    <ActShell actId="05-shatter" complete={p >= 0.98}>
      <div className="sticky top-0 flex h-screen items-center justify-center">
        <p
          className="font-mono text-[11px] tracking-[0.34em] text-ramp-6"
          style={{ opacity: labelIn }}
        >
          PERSON
          <span className="mx-4 text-ramp-3">&rarr;</span>
          WORK
        </p>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 5: Register both**

In `src/acts/index.tsx`, render `<Act04Portrait />` then `<Act05Shatter />` after `<Act03Data />`.

- [ ] **Step 6: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 7: Verify the transition by eye**

Run `npm run dev`, scroll slowly from act 03 to act 06, and confirm the same particles carry through lattice → portrait → shatter without any visible reset or crossfade. This is source section 43's Priority 2 and the justification for the whole hybrid architecture; if the particles visibly restart, the bug is in `blendFor` leg ordering, not in these components.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: acts 04 and 05, portrait assembly and the person-to-work shatter"
```

---

## Task 16: Act 06 — Experience

**Files:**
- Create: `src/acts/06-experience/index.tsx`
- Modify: `src/acts/index.tsx`
- Test: `src/acts/06-experience/index.test.tsx`

**Interfaces:**
- Consumes: `experience` from `@/content/content`; `ActShell`
- Produces: `<Act06Experience />`

- [ ] **Step 1: Write the failing test**

`src/acts/06-experience/index.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, cleanup, fireEvent } from '@testing-library/react'
import { Act06Experience } from './index'
import { useScrollStore } from '@/scroll/store'
import { experience } from '@/content/content'

beforeEach(() => {
  cleanup()
  useScrollStore.setState({ scrollY: 0, viewportH: 1000, ranges: {} })
  globalThis.ResizeObserver = class {
    observe() {} ; unobserve() {} ; disconnect() {}
  } as never
})

describe('Act06Experience', () => {
  it('renders the command prompt rather than a plain timeline heading', () => {
    const { container } = render(<Act06Experience />)
    expect(container.textContent).toContain('$ experience --list')
  })

  it('lists every experience entry with its ordinal', () => {
    const { container } = render(<Act06Experience />)
    for (const e of experience) {
      expect(container.textContent).toContain(e.company)
      expect(container.textContent).toContain(e.n)
    }
  })

  it('starts collapsed', () => {
    const { container } = render(<Act06Experience />)
    expect(container.textContent).not.toContain(experience[0].responsibilities[0])
  })

  it('expands an entry when clicked', () => {
    const { container, getByRole } = render(<Act06Experience />)
    fireEvent.click(getByRole('button', { name: new RegExp(experience[0].company) }))
    expect(container.textContent).toContain(experience[0].responsibilities[0])
  })

  it('collapses again on a second click', () => {
    const { container, getByRole } = render(<Act06Experience />)
    const btn = getByRole('button', { name: new RegExp(experience[0].company) })
    fireEvent.click(btn)
    fireEvent.click(btn)
    expect(container.textContent).not.toContain(experience[0].responsibilities[0])
  })

  it('marks expansion state for assistive technology', () => {
    const { getByRole } = render(<Act06Experience />)
    const btn = getByRole('button', { name: new RegExp(experience[0].company) })
    expect(btn.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(btn)
    expect(btn.getAttribute('aria-expanded')).toBe('true')
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/06-experience`
Expected: FAIL — cannot resolve `./index`.

- [ ] **Step 3: Write the act**

`src/acts/06-experience/index.tsx`:

```tsx
'use client'
import { useState } from 'react'
import { ActShell } from '@/acts/ActShell'
import { experience } from '@/content/content'

/**
 * Source sections 8 and 9. A command-history interface, not a timeline. The
 * optional 3D career path is CSS 3D depth applied to these rows rather than a
 * WebGL scene, which keeps a text-heavy act readable and adds no scene to the
 * lazy-mount budget.
 */
export function Act06Experience() {
  const [open, setOpen] = useState<string | null>(null)

  return (
    <ActShell actId="06-experience" complete>
      <div className="mx-auto flex min-h-screen w-[min(92vw,56rem)] flex-col justify-center py-32">
        <p className="font-mono text-[12px] tracking-[0.18em] text-ramp-6">
          $ experience --list
        </p>

        <ul className="mt-14 [perspective:1400px]">
          {experience.map((e, i) => {
            const isOpen = open === e.n
            return (
              <li key={e.n} className="border-t border-ramp-2 last:border-b">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : e.n)}
                  className="group grid w-full grid-cols-[3rem_1fr_auto] items-baseline gap-4 py-7 text-left transition-transform duration-500 ease-out"
                  style={{
                    // The career path: each row sits slightly further back,
                    // lifting toward the viewer when opened.
                    transform: isOpen
                      ? 'translateZ(28px)'
                      : `translateZ(${-i * 14}px)`,
                  }}
                >
                  <span className="font-mono text-[11px] text-ramp-4">{e.n}</span>
                  <span className="font-grotesk text-[clamp(1.3rem,3.4vw,2.4rem)] tracking-[-0.02em] text-ramp-7 group-hover:text-ramp-8">
                    {e.company}
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.18em] text-ramp-5">
                    {e.duration}
                  </span>
                </button>

                {isOpen && (
                  <div className="grid grid-cols-[3rem_1fr] gap-4 pb-10">
                    <span />
                    <div>
                      <p className="font-mono text-[11px] tracking-[0.2em] text-ramp-6">
                        {e.role}
                      </p>
                      <p className="mt-5 max-w-[42rem] font-grotesk text-[15px] leading-relaxed text-ramp-6">
                        {e.summary}
                      </p>
                      <ul className="mt-6 space-y-2">
                        {e.responsibilities.map((r) => (
                          <li key={r} className="flex gap-3 font-mono text-[11px] leading-[1.9] text-ramp-5">
                            <span className="text-ramp-3">&mdash;</span>
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                      <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2">
                        {e.tech.map((t) => (
                          <li key={t} className="font-mono text-[10px] tracking-[0.22em] text-ramp-4">
                            {t}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/06-experience`
Expected: PASS, 6 tests.

- [ ] **Step 5: Register it**

In `src/acts/index.tsx`, render `<Act06Experience />` after `<Act05Shatter />`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: act 06 experience as an expandable command-history interface"
```

---

## Task 17: Act 07 — Projects

**Files:**
- Create: `src/acts/07-projects/index.tsx`
- Modify: `src/acts/index.tsx`
- Test: `src/acts/07-projects/index.test.tsx`

**Interfaces:**
- Consumes: `projects` from `@/content/content`; `useActProgress`; `ActShell`
- Produces: `<Act07Projects />`

- [ ] **Step 1: Write the failing test**

`src/acts/07-projects/index.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { Act07Projects } from './index'
import { useScrollStore } from '@/scroll/store'
import { projects } from '@/content/content'

beforeEach(() => {
  cleanup()
  useScrollStore.setState({ scrollY: 0, viewportH: 1000, ranges: {} })
  globalThis.ResizeObserver = class {
    observe() {} ; unobserve() {} ; disconnect() {}
  } as never
})

describe('Act07Projects', () => {
  it('renders each project as a case study, not a card grid', () => {
    const { container } = render(<Act07Projects />)
    for (const p of projects) {
      expect(container.textContent).toContain(p.name)
      expect(container.textContent).toContain(p.positioning)
    }
  })

  it('shows every pipeline stage', () => {
    const { container } = render(<Act07Projects />)
    for (const stage of projects[1].pipeline) {
      expect(container.textContent).toContain(stage)
    }
  })

  it('shows every technology', () => {
    const { container } = render(<Act07Projects />)
    for (const t of projects[0].tech) {
      expect(container.textContent).toContain(t)
    }
  })

  it('omits the live link when no URL is configured yet', () => {
    const { queryByRole } = render(<Act07Projects />)
    // Both projects have liveUrl: null until assets arrive.
    expect(queryByRole('link', { name: /OPEN LIVE/i })).toBeNull()
  })

  it('renders a disabled pending marker in place of a missing live link', () => {
    const { container } = render(<Act07Projects />)
    expect(container.textContent).toContain('LINK PENDING')
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/07-projects`
Expected: FAIL — cannot resolve `./index`.

- [ ] **Step 3: Write the act**

`src/acts/07-projects/index.tsx`:

```tsx
'use client'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { projects } from '@/content/content'

/**
 * Source sections 10 and 11. Each project is a case study, never one of a grid
 * of cards. The particle plane behind this act is supplied by the persistent
 * canvas resolving to its `project` buffer.
 */
export function Act07Projects() {
  const p = useActProgress('07-projects')

  return (
    <ActShell actId="07-projects" complete={p >= 0.9}>
      <div className="mx-auto w-[min(92vw,60rem)] py-32">
        {projects.map((proj) => (
          <article key={proj.n} className="mb-40 last:mb-0">
            <header className="flex items-baseline gap-5">
              <span className="font-mono text-[11px] text-ramp-4">{proj.n}</span>
              <h2 className="font-grotesk text-[clamp(1.6rem,4.4vw,3.2rem)] tracking-[-0.025em] text-ramp-8">
                {proj.name}
              </h2>
            </header>

            <p className="mt-8 max-w-[40rem] font-grotesk text-[clamp(0.95rem,1.5vw,1.15rem)] leading-relaxed text-ramp-6">
              {proj.positioning}
            </p>

            <ol className="mt-12 flex flex-wrap items-center gap-x-3 gap-y-3">
              {proj.pipeline.map((stage, i) => (
                <li key={stage} className="flex items-center gap-3">
                  <span className="border border-ramp-2 px-3 py-2 font-mono text-[10px] tracking-[0.2em] text-ramp-6">
                    {stage}
                  </span>
                  {i < proj.pipeline.length - 1 && (
                    <span aria-hidden="true" className="text-ramp-3">&rarr;</span>
                  )}
                </li>
              ))}
            </ol>

            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2">
              {proj.tech.map((t) => (
                <li key={t} className="font-mono text-[10px] tracking-[0.22em] text-ramp-4">
                  {t}
                </li>
              ))}
            </ul>

            <div className="mt-12 flex gap-8">
              {proj.liveUrl ? (
                <a
                  href={proj.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="open"
                  className="font-mono text-[11px] tracking-[0.22em] text-ramp-8 underline-offset-8 hover:underline"
                >
                  OPEN LIVE PROJECT &#8599;
                </a>
              ) : (
                // Never render a dead link. Until a URL is configured the
                // absence is stated plainly rather than disguised.
                <span className="font-mono text-[11px] tracking-[0.22em] text-ramp-3">
                  LINK PENDING
                </span>
              )}

              {proj.sourceUrl && (
                <a
                  href={proj.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="code"
                  className="font-mono text-[11px] tracking-[0.22em] text-ramp-6 underline-offset-8 hover:underline"
                >
                  SOURCE &#8599;
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/07-projects`
Expected: PASS, 5 tests.

- [ ] **Step 5: Register it**

In `src/acts/index.tsx`, render `<Act07Projects />` after `<Act06Experience />`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: act 07 projects as case studies with honest pending links"
```

---

## Task 18: Act 08 — Chaos to architecture to under the hood

The largest 2D act, and one continuous movement rather than three sections. The same node set is reused throughout: positions interpolate, nodes are never swapped, so it reads as one idea.

**Files:**
- Create: `src/acts/08-under-the-hood/graph.ts`, `src/acts/08-under-the-hood/index.tsx`
- Modify: `src/acts/index.tsx`
- Test: `src/acts/08-under-the-hood/graph.test.ts`

**Interfaces:**
- Consumes: `clamp01` from `@/scroll/progress`; `useActProgress`; `ActShell`
- Produces:
  - `type Node = { id: string; chaos: [number, number]; order: [number, number] }`
  - `NODES: Node[]`, `EDGES: [string, string][]`
  - `nodeAt(node: Node, progress: number): [number, number]`
  - `packetsAt(progress: number): { edge: [string,string]; verb: string; t: number }[]`

- [ ] **Step 1: Write the failing test**

`src/acts/08-under-the-hood/graph.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { NODES, EDGES, nodeAt, packetsAt } from './graph'

describe('architecture graph', () => {
  it('gives every node both a chaos and an ordered position', () => {
    for (const n of NODES) {
      expect(n.chaos).toHaveLength(2)
      expect(n.order).toHaveLength(2)
    }
  })

  it('has unique node ids', () => {
    expect(new Set(NODES.map(n => n.id)).size).toBe(NODES.length)
  })

  it('connects only known nodes', () => {
    const ids = new Set(NODES.map(n => n.id))
    for (const [a, b] of EDGES) {
      expect(ids.has(a)).toBe(true)
      expect(ids.has(b)).toBe(true)
    }
  })

  it('starts at the chaos position', () => {
    expect(nodeAt(NODES[0], 0)).toEqual(NODES[0].chaos)
  })

  it('ends at the ordered position', () => {
    expect(nodeAt(NODES[0], 1)).toEqual(NODES[0].order)
  })

  it('settles into architecture before the halfway point, leaving room for packets', () => {
    const n = NODES[0]
    expect(nodeAt(n, 0.55)).toEqual(n.order)
  })

  it('keeps every interpolated position on screen', () => {
    for (const n of NODES) {
      for (let p = 0; p <= 1; p += 0.05) {
        const [x, y] = nodeAt(n, p)
        expect(x).toBeGreaterThanOrEqual(0)
        expect(x).toBeLessThanOrEqual(100)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(100)
      }
    }
  })

  it('emits no packets while the graph is still forming', () => {
    expect(packetsAt(0.2)).toHaveLength(0)
  })

  it('emits packets once the architecture has settled', () => {
    expect(packetsAt(0.8).length).toBeGreaterThan(0)
  })

  it('labels packets with HTTP verbs', () => {
    for (const p of packetsAt(0.9)) {
      expect(['GET', 'POST', 'PUT', 'DELETE']).toContain(p.verb)
    }
  })

  it('keeps packet position along its edge within 0..1', () => {
    for (const p of packetsAt(0.85)) {
      expect(p.t).toBeGreaterThanOrEqual(0)
      expect(p.t).toBeLessThanOrEqual(1)
    }
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/08-under-the-hood`
Expected: FAIL — cannot resolve `./graph`.

- [ ] **Step 3: Write the graph**

`src/acts/08-under-the-hood/graph.ts`:

```ts
import { clamp01 } from '@/scroll/progress'

export type Node = {
  id: string
  /** Scattered entry position, in percent (source section 29). */
  chaos: [number, number]
  /** Settled architecture position, in percent (source sections 12 and 13). */
  order: [number, number]
}

/**
 * One node set for the whole act. Source section 29's scattered labels ARE
 * section 13's architecture nodes - they only move. Swapping node sets between
 * phases would turn one idea into three diagrams.
 */
export const NODES: Node[] = [
  { id: 'USER',      chaos: [12, 78], order: [50, 6] },
  { id: 'FRONTEND',  chaos: [82, 14], order: [50, 22] },
  { id: 'API',       chaos: [34, 26], order: [50, 40] },
  { id: 'BACKEND',   chaos: [8, 44],  order: [26, 58] },
  { id: 'AI',        chaos: [90, 62], order: [74, 58] },
  { id: 'DATABASE',  chaos: [58, 90], order: [26, 76] },
  { id: 'RAG',       chaos: [70, 36], order: [74, 76] },
  { id: 'CACHE',     chaos: [22, 10], order: [26, 92] },
]

export const EDGES: [string, string][] = [
  ['USER', 'FRONTEND'],
  ['FRONTEND', 'API'],
  ['API', 'BACKEND'],
  ['API', 'AI'],
  ['BACKEND', 'DATABASE'],
  ['AI', 'RAG'],
  ['DATABASE', 'CACHE'],
]

/** Chaos resolves into architecture over the first half of the act. */
const SETTLE_BY = 0.5

export function nodeAt(node: Node, progress: number): [number, number] {
  const t = clamp01(clamp01(progress) / SETTLE_BY)
  // Ease-out cubic: the labels rush in and then settle rather than sliding
  // linearly, which reads as chaos resolving rather than a transition.
  const e = 1 - Math.pow(1 - t, 3)
  return [
    node.chaos[0] + (node.order[0] - node.chaos[0]) * e,
    node.chaos[1] + (node.order[1] - node.chaos[1]) * e,
  ]
}

const VERBS = ['GET', 'POST', 'PUT', 'DELETE'] as const

/**
 * Source section 14. Packets only travel once the architecture exists - a
 * request cannot move through a system that has not formed yet.
 */
export function packetsAt(progress: number) {
  const p = clamp01(progress)
  if (p < SETTLE_BY + 0.1) return []

  const phase = (p - SETTLE_BY - 0.1) / (1 - SETTLE_BY - 0.1)
  return EDGES.map((edge, i) => ({
    edge,
    verb: VERBS[i % VERBS.length],
    // Staggered so packets do not move in lockstep.
    t: clamp01((phase * 2.2 - i * 0.12) % 1),
  }))
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/08-under-the-hood`
Expected: PASS, 11 tests.

- [ ] **Step 5: Write the act**

`src/acts/08-under-the-hood/index.tsx`:

```tsx
'use client'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { EDGES, NODES, nodeAt, packetsAt } from './graph'
import { RAMP } from '@/design/tokens'

/**
 * SVG rather than WebGL: this is a flat node-and-edge diagram where 3D adds
 * cost and subtracts legibility (spec section 4).
 */
export function Act08UnderTheHood() {
  const p = useActProgress('08-under-the-hood')
  const pos = Object.fromEntries(NODES.map((n) => [n.id, nodeAt(n, p)]))
  const packets = packetsAt(p)
  const settled = p >= 0.5
  const headingIn = Math.max(0, Math.min(1, (p - 0.42) / 0.18))

  return (
    <ActShell actId="08-under-the-hood" complete={p >= 0.95}>
      <div className="sticky top-0 h-screen">
        <h2
          className="absolute left-1/2 top-12 -translate-x-1/2 font-mono text-[11px] tracking-[0.34em] text-ramp-6"
          style={{ opacity: headingIn }}
        >
          UNDER THE HOOD
        </h2>

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full"
          role="img"
          aria-label="System architecture: user through frontend and API to backend, AI, database, RAG and cache"
        >
          {/* Edges fade in only as the architecture settles - drawing them
              during the chaos phase would imply structure that is not there. */}
          <g stroke={RAMP[2]} strokeWidth="0.18" opacity={settled ? 1 : Math.max(0, (p - 0.32) / 0.18)}>
            {EDGES.map(([a, b]) => (
              <line key={`${a}-${b}`} x1={pos[a][0]} y1={pos[a][1]} x2={pos[b][0]} y2={pos[b][1]} />
            ))}
          </g>

          {packets.map(({ edge: [a, b], verb, t }) => {
            const x = pos[a][0] + (pos[b][0] - pos[a][0]) * t
            const y = pos[a][1] + (pos[b][1] - pos[a][1]) * t
            return (
              <g key={`${a}-${b}-packet`}>
                <circle cx={x} cy={y} r="0.55" fill={RAMP[8]} />
                <text x={x + 1.2} y={y - 0.8} fill={RAMP[5]} fontSize="1.5" fontFamily="monospace">
                  {verb}
                </text>
              </g>
            )
          })}

          {NODES.map((n) => (
            <text
              key={n.id}
              x={pos[n.id][0]}
              y={pos[n.id][1]}
              fill={settled ? RAMP[7] : RAMP[5]}
              fontSize="2.1"
              fontFamily="monospace"
              letterSpacing="0.22"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {n.id}
            </text>
          ))}
        </svg>

        <p
          className="absolute bottom-14 left-1/2 -translate-x-1/2 font-mono text-[10px] tracking-[0.24em] text-ramp-4"
          style={{ opacity: headingIn }}
        >
          WHAT YOU SEE ON SCREEN IS ONLY THE SURFACE
        </p>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 6: Register it**

In `src/acts/index.tsx`, render `<Act08UnderTheHood />` after `<Act07Projects />`.

- [ ] **Step 7: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: act 08 chaos resolving into architecture with travelling API packets"
```

---

## Task 19: Act 09 — 3D database

The first lazy scene. It establishes the pattern every later set piece follows: `useSceneLifecycle` gates the mount, `disposeObject` runs on unmount.

**Files:**
- Create: `src/three/scenes/DatabaseScene.tsx`, `src/acts/09-database/index.tsx`
- Modify: `src/acts/index.tsx`
- Test: `src/three/scenes/tableLayout.test.ts`, `src/three/scenes/tableLayout.ts`

**Interfaces:**
- Consumes: `useSceneLifecycle`, `disposeObject`, `getActProgress`, `RAMP`
- Produces: `rowsToTables(count: number, tables: number): { table: number; row: number; x: number; y: number; z: number }[]`, `<DatabaseScene />`, `<Act09Database />`

- [ ] **Step 1: Write the failing test**

`src/three/scenes/tableLayout.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { rowsToTables } from './tableLayout'

describe('rowsToTables', () => {
  it('produces one entry per node', () => {
    expect(rowsToTables(60, 3)).toHaveLength(60)
  })

  it('distributes nodes across the requested tables', () => {
    const tables = new Set(rowsToTables(60, 3).map(r => r.table))
    expect(tables.size).toBe(3)
  })

  it('numbers rows from zero within each table', () => {
    const first = rowsToTables(60, 3).filter(r => r.table === 0)
    expect(first[0].row).toBe(0)
    expect(first.at(-1)!.row).toBe(first.length - 1)
  })

  it('stacks rows downward within a table', () => {
    const rows = rowsToTables(60, 3).filter(r => r.table === 0)
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].y).toBeLessThan(rows[i - 1].y)
    }
  })

  it('separates tables along x', () => {
    const rows = rowsToTables(60, 3)
    const xs = [0, 1, 2].map(t => rows.find(r => r.table === t)!.x)
    expect(new Set(xs).size).toBe(3)
  })

  it('emits no NaN', () => {
    for (const r of rowsToTables(60, 3)) {
      for (const v of [r.x, r.y, r.z]) expect(Number.isNaN(v)).toBe(false)
    }
  })

  it('handles zero nodes', () => {
    expect(rowsToTables(0, 3)).toEqual([])
  })

  it('handles a single table', () => {
    expect(new Set(rowsToTables(10, 1).map(r => r.table)).size).toBe(1)
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/three/scenes/tableLayout.test.ts`
Expected: FAIL — cannot resolve `./tableLayout`.

- [ ] **Step 3: Write the layout**

`src/three/scenes/tableLayout.ts`:

```ts
/**
 * Source section 15: floating data nodes organise themselves into tables, then
 * the camera pulls back to reveal the tables are part of a larger structure.
 */
export function rowsToTables(count: number, tables: number) {
  if (count <= 0 || tables <= 0) return []
  const perTable = Math.ceil(count / tables)

  return Array.from({ length: count }, (_, i) => {
    const table = Math.min(tables - 1, Math.floor(i / perTable))
    const row = i - table * perTable
    return {
      table,
      row,
      x: (table - (tables - 1) / 2) * 7.5,
      y: 3.2 - row * 0.46,
      z: 0,
    }
  })
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/three/scenes/tableLayout.test.ts`
Expected: PASS, 8 tests.

- [ ] **Step 5: Write the scene**

`src/three/scenes/DatabaseScene.tsx`:

```tsx
'use client'
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { rowsToTables } from './tableLayout'
import { disposeObject } from '@/three/lib/dispose'
import { getActProgress } from '@/scroll/store'
import { RAMP } from '@/design/tokens'

const NODE_COUNT = 180
const TABLES = 3
const dummy = new THREE.Object3D()

function Nodes() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const { scene } = useThree()

  const targets = useMemo(() => rowsToTables(NODE_COUNT, TABLES), [])
  const scattered = useMemo(
    () =>
      Array.from({ length: NODE_COUNT }, (_, i) => {
        const a = i * 2.399963
        const r = 5 + (i % 11) * 0.42
        return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.6, z: Math.sin(a * 1.7) * 4 }
      }),
    [],
  )

  // Every lazy scene disposes what it created. Without this the WebGL context
  // accumulates buffers across the scroll until the browser drops it.
  useEffect(() => () => { disposeObject(scene) }, [scene])

  useFrame((state, dt) => {
    const m = mesh.current
    if (!m) return
    const p = getActProgress('09-database')
    const k = 1 - Math.exp(-5 * dt)

    for (let i = 0; i < NODE_COUNT; i++) {
      const s = scattered[i]
      const t = targets[i]
      dummy.position.set(
        s.x + (t.x - s.x) * p,
        s.y + (t.y - s.y) * p,
        s.z + (t.z - s.z) * p,
      )
      dummy.scale.setScalar(0.06 + p * 0.02)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true

    // Pull back once the tables have formed, revealing the larger structure.
    const targetZ = 14 + p * 10
    state.camera.position.z += (targetZ - state.camera.position.z) * k
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, NODE_COUNT]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color={RAMP[6]} toneMapped={false} />
    </instancedMesh>
  )
}

export default function DatabaseScene() {
  return (
    <Canvas camera={{ position: [0, 0, 14], fov: 45 }} dpr={[1, 1.75]} gl={{ alpha: true }}>
      <fog attach="fog" args={[RAMP[0], 16, 44]} />
      <Nodes />
    </Canvas>
  )
}
```

- [ ] **Step 6: Write the act**

`src/acts/09-database/index.tsx`:

```tsx
'use client'
import dynamic from 'next/dynamic'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { useSceneLifecycle } from '@/three/lib/useSceneLifecycle'

// ssr:false and a dynamic import together keep this scene out of the initial
// bundle - only the identity canvas exists at page load (spec section 8).
const DatabaseScene = dynamic(() => import('@/three/scenes/DatabaseScene'), { ssr: false })

export function Act09Database() {
  const p = useActProgress('09-database')
  const { mounted, ref } = useSceneLifecycle()

  return (
    <ActShell actId="09-database" complete={p >= 0.9}>
      <div ref={ref} className="sticky top-0 h-screen">
        {mounted && <DatabaseScene />}

        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-12">
          <p className="font-mono text-[11px] tracking-[0.34em] text-ramp-6">DATA</p>
          <p
            className="self-end font-mono text-[10px] leading-[2] tracking-[0.2em] text-ramp-5"
            style={{ opacity: Math.max(0, (p - 0.6) / 0.4) }}
          >
            USERS &middot; SESSIONS &middot; DOCUMENTS
          </p>
        </div>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 7: Register it**

In `src/acts/index.tsx`, render `<Act09Database />` after `<Act08UnderTheHood />`.

- [ ] **Step 8: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: act 09 lazy database scene, nodes organising into tables"
```

---

## Task 20: Act 10 — AI / RAG pipeline

**Files:**
- Create: `src/three/scenes/RagScene.tsx`, `src/acts/10-rag/index.tsx`, `src/acts/10-rag/stages.ts`
- Modify: `src/acts/index.tsx`
- Test: `src/acts/10-rag/stages.test.ts`

**Interfaces:**
- Consumes: `clamp01`, `useSceneLifecycle`, `disposeObject`, `getActProgress`, `RAMP`
- Produces: `STAGES: string[]`, `activeStage(progress: number): number`, `<RagScene />`, `<Act10Rag />`

- [ ] **Step 1: Write the failing test**

`src/acts/10-rag/stages.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { STAGES, activeStage } from './stages'

describe('RAG pipeline stages', () => {
  it('lists the six stages from the source spec in order', () => {
    expect(STAGES).toEqual([
      'DOCUMENTS', 'EMBEDDINGS', 'VECTOR SPACE', 'RETRIEVAL', 'LLM', 'RESPONSE',
    ])
  })

  it('starts on the first stage', () => {
    expect(activeStage(0)).toBe(0)
  })

  it('ends on the last stage', () => {
    expect(activeStage(1)).toBe(STAGES.length - 1)
  })

  it('advances monotonically', () => {
    let prev = -1
    for (let p = 0; p <= 1; p += 0.02) {
      const s = activeStage(p)
      expect(s).toBeGreaterThanOrEqual(prev)
      prev = s
    }
  })

  it('never returns an out-of-range index', () => {
    for (const p of [-5, 0, 0.5, 1, 42]) {
      expect(activeStage(p)).toBeGreaterThanOrEqual(0)
      expect(activeStage(p)).toBeLessThan(STAGES.length)
    }
  })

  it('spends roughly equal scroll on each stage', () => {
    expect(activeStage(0.2)).toBe(1)
    expect(activeStage(0.5)).toBe(3)
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/10-rag`
Expected: FAIL — cannot resolve `./stages`.

- [ ] **Step 3: Write the stages**

`src/acts/10-rag/stages.ts`:

```ts
import { clamp01 } from '@/scroll/progress'

/**
 * Source section 16. The visitor should understand the pipeline by watching it,
 * so each stage is named and held rather than blurred into a generic "AI"
 * animation.
 */
export const STAGES = [
  'DOCUMENTS',
  'EMBEDDINGS',
  'VECTOR SPACE',
  'RETRIEVAL',
  'LLM',
  'RESPONSE',
] as const

export function activeStage(progress: number): number {
  const p = clamp01(progress)
  return Math.min(STAGES.length - 1, Math.floor(p * STAGES.length))
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/10-rag`
Expected: PASS, 6 tests.

- [ ] **Step 5: Write the scene**

`src/three/scenes/RagScene.tsx`:

```tsx
'use client'
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { disposeObject } from '@/three/lib/dispose'
import { getActProgress } from '@/scroll/store'
import { RAMP } from '@/design/tokens'

const COUNT = 900
const dummy = new THREE.Object3D()

function Pipeline() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const { scene } = useThree()

  // Three arrangements the particles pass through: loose document sheets, a
  // structured embedding lattice, and a converged retrieval cone.
  const forms = useMemo(() => {
    const docs: THREE.Vector3[] = []
    const lattice: THREE.Vector3[] = []
    const cone: THREE.Vector3[] = []
    for (let i = 0; i < COUNT; i++) {
      const sheet = i % 3
      docs.push(new THREE.Vector3(
        (sheet - 1) * 4 + ((i % 17) / 17 - 0.5) * 2.4,
        ((Math.floor(i / 17) % 23) / 23 - 0.5) * 3.4,
        (sheet - 1) * 0.6,
      ))
      const a = i * 2.399963
      const r = 3.4 * Math.sqrt((i + 0.5) / COUNT)
      lattice.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, ((i % 9) / 9 - 0.5) * 4))
      const t = i / COUNT
      cone.push(new THREE.Vector3(
        Math.cos(a) * (1 - t) * 2.6,
        Math.sin(a) * (1 - t) * 2.6,
        -4 + t * 8,
      ))
    }
    return { docs, lattice, cone }
  }, [])

  useEffect(() => () => { disposeObject(scene) }, [scene])

  useFrame(() => {
    const m = mesh.current
    if (!m) return
    const p = getActProgress('10-rag')

    // Two legs: documents -> embeddings (first half), embeddings -> retrieval
    // cone (second half).
    const leg = p < 0.5 ? 0 : 1
    const mix = leg === 0 ? p / 0.5 : (p - 0.5) / 0.5
    const from = leg === 0 ? forms.docs : forms.lattice
    const to = leg === 0 ? forms.lattice : forms.cone

    for (let i = 0; i < COUNT; i++) {
      dummy.position.lerpVectors(from[i], to[i], mix)
      dummy.scale.setScalar(0.03)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} frustumCulled={false}>
      <sphereGeometry args={[1, 5, 5]} />
      <meshBasicMaterial color={RAMP[7]} toneMapped={false} />
    </instancedMesh>
  )
}

export default function RagScene() {
  return (
    <Canvas camera={{ position: [0, 0, 11], fov: 45 }} dpr={[1, 1.75]} gl={{ alpha: true }}>
      <fog attach="fog" args={[RAMP[0], 12, 30]} />
      <Pipeline />
    </Canvas>
  )
}
```

- [ ] **Step 6: Write the act**

`src/acts/10-rag/index.tsx`:

```tsx
'use client'
import dynamic from 'next/dynamic'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { useSceneLifecycle } from '@/three/lib/useSceneLifecycle'
import { STAGES, activeStage } from './stages'

const RagScene = dynamic(() => import('@/three/scenes/RagScene'), { ssr: false })

export function Act10Rag() {
  const p = useActProgress('10-rag')
  const { mounted, ref } = useSceneLifecycle()
  const active = activeStage(p)

  return (
    <ActShell actId="10-rag" complete={p >= 0.9}>
      <div ref={ref} className="sticky top-0 h-screen">
        {mounted && <RagScene />}

        <ol className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 space-y-4">
          {STAGES.map((stage, i) => (
            <li
              key={stage}
              className={`font-mono text-[11px] tracking-[0.24em] transition-colors duration-500 ${
                i === active ? 'text-ramp-8' : i < active ? 'text-ramp-5' : 'text-ramp-3'
              }`}
            >
              <span className="mr-4 text-ramp-3">{String(i + 1).padStart(2, '0')}</span>
              {stage}
            </li>
          ))}
        </ol>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 7: Register it**

In `src/acts/index.tsx`, render `<Act10Rag />` after `<Act09Database />`.

- [ ] **Step 8: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: act 10 RAG pipeline as a watchable six-stage transformation"
```

---

## Task 21: Act 11 — 3D Git graph

**Files:**
- Create: `src/acts/11-git/commits.ts`, `src/three/scenes/GitScene.tsx`, `src/acts/11-git/index.tsx`
- Modify: `src/acts/index.tsx`
- Test: `src/acts/11-git/commits.test.ts`

**Interfaces:**
- Consumes: `clamp01`, `useSceneLifecycle`, `disposeObject`, `getActProgress`, `RAMP`
- Produces: `type Commit = { id: string; branch: string; x: number; y: number; z: number; parent: string | null }`, `COMMITS: Commit[]`, `revealedCount(progress: number): number`, `<GitScene />`, `<Act11Git />`

- [ ] **Step 1: Write the failing test**

`src/acts/11-git/commits.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { COMMITS, BRANCHES, revealedCount } from './commits'

describe('git graph', () => {
  it('uses the four branches from the source spec', () => {
    expect(BRANCHES).toEqual(['feature', 'development', 'main', 'production'])
  })

  it('gives every commit a known branch', () => {
    for (const c of COMMITS) expect(BRANCHES).toContain(c.branch)
  })

  it('has unique commit ids', () => {
    expect(new Set(COMMITS.map(c => c.id)).size).toBe(COMMITS.length)
  })

  it('references only existing parents', () => {
    const ids = new Set(COMMITS.map(c => c.id))
    for (const c of COMMITS) {
      if (c.parent !== null) expect(ids.has(c.parent)).toBe(true)
    }
  })

  it('starts with a rootless commit', () => {
    expect(COMMITS[0].parent).toBeNull()
  })

  it('ends on production, since the act hands off to deployment', () => {
    expect(COMMITS.at(-1)!.branch).toBe('production')
  })

  it('separates branches along one axis so they read as lanes', () => {
    const byBranch = new Map(BRANCHES.map(b => [b, COMMITS.filter(c => c.branch === b)[0]?.x]))
    expect(new Set([...byBranch.values()]).size).toBe(BRANCHES.length)
  })

  it('reveals no commits at the start and all at the end', () => {
    expect(revealedCount(0)).toBe(0)
    expect(revealedCount(1)).toBe(COMMITS.length)
  })

  it('reveals commits monotonically', () => {
    let prev = -1
    for (let p = 0; p <= 1; p += 0.02) {
      const n = revealedCount(p)
      expect(n).toBeGreaterThanOrEqual(prev)
      prev = n
    }
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/11-git`
Expected: FAIL — cannot resolve `./commits`.

- [ ] **Step 3: Write the graph**

`src/acts/11-git/commits.ts`:

```ts
import { clamp01 } from '@/scroll/progress'

export const BRANCHES = ['feature', 'development', 'main', 'production'] as const
export type Branch = (typeof BRANCHES)[number]

export type Commit = {
  id: string
  branch: Branch
  x: number
  y: number
  z: number
  parent: string | null
}

const LANE: Record<Branch, number> = {
  feature: -4.5,
  development: -1.5,
  main: 1.5,
  production: 4.5,
}

/**
 * Source section 17: feature -> development -> main -> production, ending at a
 * deployed production node that hands off directly to the deployment terminal.
 */
export const COMMITS: Commit[] = [
  { id: 'c1', branch: 'feature',     x: LANE.feature,     y: 6,    z: 0,    parent: null },
  { id: 'c2', branch: 'feature',     x: LANE.feature,     y: 4.2,  z: -0.6, parent: 'c1' },
  { id: 'c3', branch: 'development', x: LANE.development, y: 2.6,  z: 0.4,  parent: 'c2' },
  { id: 'c4', branch: 'development', x: LANE.development, y: 0.9,  z: -0.4, parent: 'c3' },
  { id: 'c5', branch: 'main',        x: LANE.main,        y: -0.7, z: 0.5,  parent: 'c4' },
  { id: 'c6', branch: 'main',        x: LANE.main,        y: -2.4, z: -0.5, parent: 'c5' },
  { id: 'c7', branch: 'production',  x: LANE.production,  y: -4.2, z: 0,    parent: 'c6' },
]

export function revealedCount(progress: number): number {
  return Math.round(clamp01(progress) * COMMITS.length)
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/11-git`
Expected: PASS, 9 tests.

- [ ] **Step 5: Write the scene**

`src/three/scenes/GitScene.tsx`:

```tsx
'use client'
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { COMMITS, revealedCount } from '@/acts/11-git/commits'
import { disposeObject } from '@/three/lib/dispose'
import { getActProgress } from '@/scroll/store'
import { RAMP } from '@/design/tokens'

function Graph() {
  const group = useRef<THREE.Group>(null)
  const { scene } = useThree()

  const edges = useMemo(
    () =>
      COMMITS.filter(c => c.parent).map((c) => {
        const p = COMMITS.find(x => x.id === c.parent)!
        return {
          id: `${p.id}-${c.id}`,
          points: [
            new THREE.Vector3(p.x, p.y, p.z),
            new THREE.Vector3(c.x, c.y, c.z),
          ] as [THREE.Vector3, THREE.Vector3],
        }
      }),
    [],
  )

  useEffect(() => () => { disposeObject(scene) }, [scene])

  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    const p = getActProgress('11-git')
    const shown = revealedCount(p)
    const k = 1 - Math.exp(-5 * dt)

    g.children.forEach((child, i) => {
      const visible = i < shown * 2
      child.visible = visible
    })

    // The camera tracks down the lanes as commits land.
    const targetY = 6 - p * 10
    state.camera.position.y += (targetY - state.camera.position.y) * k
    state.camera.lookAt(0, targetY, 0)
  })

  return (
    <group ref={group}>
      {edges.map((e) => (
        <Line key={e.id} points={e.points} color={RAMP[3]} lineWidth={1} />
      ))}
      {COMMITS.map((c) => (
        <mesh key={c.id} position={[c.x, c.y, c.z]}>
          <sphereGeometry args={[0.24, 14, 14]} />
          <meshBasicMaterial
            color={c.branch === 'production' ? RAMP[8] : RAMP[6]}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}

export default function GitScene() {
  return (
    <Canvas camera={{ position: [0, 6, 13], fov: 45 }} dpr={[1, 1.75]} gl={{ alpha: true }}>
      <fog attach="fog" args={[RAMP[0], 14, 34]} />
      <Graph />
    </Canvas>
  )
}
```

- [ ] **Step 6: Write the act**

`src/acts/11-git/index.tsx`:

```tsx
'use client'
import dynamic from 'next/dynamic'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { useSceneLifecycle } from '@/three/lib/useSceneLifecycle'
import { BRANCHES } from './commits'

const GitScene = dynamic(() => import('@/three/scenes/GitScene'), { ssr: false })

export function Act11Git() {
  const p = useActProgress('11-git')
  const { mounted, ref } = useSceneLifecycle()
  const deployed = p >= 0.92

  return (
    <ActShell actId="11-git" complete={deployed}>
      <div ref={ref} className="sticky top-0 h-screen">
        {mounted && <GitScene />}

        <ul className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 space-y-3">
          {BRANCHES.map((b, i) => (
            <li
              key={b}
              className="font-mono text-[10px] tracking-[0.24em] text-ramp-4"
              style={{ paddingLeft: `${i * 0.9}rem` }}
            >
              {b}
            </li>
          ))}
        </ul>

        {/* The production node reached: 100% luminance plus the breath, the
            monochrome equivalent of turning green (spec section 5). */}
        <p
          className={`pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 font-mono text-[11px] tracking-[0.34em] transition-opacity duration-700 ${
            deployed ? 'text-ramp-8 opacity-100' : 'opacity-0'
          }`}
        >
          <span className="mr-3 inline-block animate-[breathe_2.4s_ease-in-out_infinite]">
            &#9679;
          </span>
          PRODUCTION &mdash; DEPLOYED
        </p>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 7: Register it**

In `src/acts/index.tsx`, render `<Act11Git />` after `<Act10Rag />`.

- [ ] **Step 8: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: act 11 3D git graph resolving to a deployed production node"
```

---

## Task 22: VideoTile and Act 12 — Build log

**Files:**
- Create: `src/ui/VideoTile.tsx`, `src/acts/12-build-log/index.tsx`
- Modify: `src/acts/index.tsx`
- Test: `src/ui/VideoTile.test.tsx`

**Interfaces:**
- Consumes: `buildLog` from `@/content/content`; `BuildLogTile` from `@/content/types`
- Produces: `<VideoTile tile={BuildLogTile} />`, `<Act12BuildLog />`

- [ ] **Step 1: Write the failing test**

`src/ui/VideoTile.test.tsx`:

```tsx
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { VideoTile } from './VideoTile'
import type { BuildLogTile } from '@/content/types'

const withClip: BuildLogTile = {
  label: 'DOCKER', webm: '/c/docker.webm', mp4: '/c/docker.mp4', poster: '/p.svg',
}
const withoutClip: BuildLogTile = {
  label: 'API', webm: null, mp4: null, poster: '/p.svg',
}

beforeEach(() => {
  cleanup()
  globalThis.IntersectionObserver = class {
    observe() {} ; unobserve() {} ; disconnect() {}
  } as never
})

describe('VideoTile', () => {
  it('labels the tile', () => {
    const { container } = render(<VideoTile tile={withClip} />)
    expect(container.textContent).toContain('DOCKER')
  })

  it('never preloads video data', () => {
    const { container } = render(<VideoTile tile={withClip} />)
    expect(container.querySelector('video')?.getAttribute('preload')).toBe('none')
  })

  it('sets a poster so the tile renders before any download', () => {
    const { container } = render(<VideoTile tile={withClip} />)
    expect(container.querySelector('video')?.getAttribute('poster')).toBe('/p.svg')
  })

  it('offers WebM before MP4', () => {
    const { container } = render(<VideoTile tile={withClip} />)
    const types = [...container.querySelectorAll('source')].map(s => s.getAttribute('type'))
    expect(types).toEqual(['video/webm', 'video/mp4'])
  })

  it('is muted and inline so autoplay is permitted', () => {
    const { container } = render(<VideoTile tile={withClip} />)
    const v = container.querySelector('video')!
    expect(v.hasAttribute('muted') || v.muted).toBe(true)
    expect(v.hasAttribute('playsinline')).toBe(true)
  })

  it('renders the poster alone when no clip is configured', () => {
    const { container } = render(<VideoTile tile={withoutClip} />)
    expect(container.querySelector('video')).toBeNull()
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/p.svg')
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/ui/VideoTile.test.tsx`
Expected: FAIL — cannot resolve `./VideoTile`.

- [ ] **Step 3: Write the tile**

`src/ui/VideoTile.tsx`:

```tsx
'use client'
import { useEffect, useRef } from 'react'
import type { BuildLogTile } from '@/content/types'

/**
 * Source section 18. Engineering evidence, not a video gallery: nothing
 * downloads until the tile is near, and playback stops the moment it leaves the
 * viewport (spec section 8).
 */
export function VideoTile({ tile }: { tile: BuildLogTile }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void el.play().catch(() => {})
        else el.pause()
      },
      { threshold: 0.25 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const hasClip = Boolean(tile.webm || tile.mp4)

  return (
    <figure className="group relative aspect-video overflow-hidden border border-ramp-2 bg-ramp-1">
      {hasClip ? (
        <video
          ref={ref}
          poster={tile.poster}
          preload="none"
          muted
          loop
          playsInline
          className="h-full w-full object-cover opacity-70 transition-opacity duration-500 group-hover:opacity-100"
        >
          {tile.webm && <source src={tile.webm} type="video/webm" />}
          {tile.mp4 && <source src={tile.mp4} type="video/mp4" />}
        </video>
      ) : (
        // TODO:ASSET - a clip replaces this without touching the component.
        <img src={tile.poster} alt="" className="h-full w-full object-cover opacity-60" />
      )}

      <figcaption className="absolute left-4 top-4 font-mono text-[10px] tracking-[0.24em] text-ramp-6">
        {tile.label}
      </figcaption>
    </figure>
  )
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/ui/VideoTile.test.tsx`
Expected: PASS, 6 tests.

- [ ] **Step 5: Write the act**

`src/acts/12-build-log/index.tsx`:

```tsx
'use client'
import { ActShell } from '@/acts/ActShell'
import { buildLog } from '@/content/content'
import { VideoTile } from '@/ui/VideoTile'

export function Act12BuildLog() {
  return (
    <ActShell actId="12-build-log" complete>
      <div className="mx-auto w-[min(92vw,64rem)] py-32">
        <h2 className="font-mono text-[11px] tracking-[0.34em] text-ramp-6">BUILD LOG</h2>
        <p className="mt-4 font-mono text-[10px] tracking-[0.2em] text-ramp-4">
          ENGINEERING EVIDENCE
        </p>

        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {buildLog.map((tile) => (
            <VideoTile key={tile.label} tile={tile} />
          ))}
        </div>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 6: Register it**

In `src/acts/index.tsx`, render `<Act12BuildLog />` after `<Act11Git />`.

- [ ] **Step 7: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: build log tiles that never preload and pause off-viewport"
```

---

## Task 23: Terminal UI component

The renderer for the runtime built in Task 7. One component, three mounts — typing cadence, caret, and wrap behaviour are identical everywhere.

**Files:**
- Create: `src/ui/terminal/Terminal.tsx`, `src/ui/terminal/useRunner.ts`
- Test: `src/ui/terminal/Terminal.test.tsx`

**Interfaces:**
- Consumes: `createRunner`, `Step`, `Line`, `RunnerState` from `./runtime`; `TIMING`, `RAMP` from `@/design/tokens`
- Produces:
  - `useRunner(script, opts: { drive: 'raf' | 'manual'; autoRetryMs?: number }): { state, advance, submit, retry, reset }`
  - `<Terminal state={RunnerState} onSubmit?={(v: string) => void} onRetry?={() => void} />`

- [ ] **Step 1: Write the failing test**

`src/ui/terminal/Terminal.test.tsx`:

```tsx
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, cleanup, fireEvent } from '@testing-library/react'
import { Terminal } from './Terminal'
import type { RunnerState } from './runtime'

const base: RunnerState = { lines: [], done: false, awaiting: null, failed: false }

beforeEach(cleanup)

describe('Terminal', () => {
  it('renders every line in order', () => {
    const { container } = render(
      <Terminal state={{ ...base, lines: [
        { kind: 'cmd', text: '$ npm install' },
        { kind: 'out', text: 'Resolving...' },
      ] }} />,
    )
    const text = container.textContent ?? ''
    expect(text.indexOf('$ npm install')).toBeLessThan(text.indexOf('Resolving...'))
  })

  it('renders a progress line as a ten-cell bar', () => {
    const { container } = render(
      <Terminal state={{ ...base, lines: [{ kind: 'progress', text: 'Uploading', pct: 0.5 }] }} />,
    )
    expect(container.textContent).toContain('50%')
  })

  it('shows retry and view-log actions when the run has failed', () => {
    const { getByRole } = render(<Terminal state={{ ...base, failed: true }} onRetry={() => {}} />)
    expect(getByRole('button', { name: /RETRY/i })).toBeTruthy()
    expect(getByRole('button', { name: /VIEW LOGS/i })).toBeTruthy()
  })

  it('marks the failed state for inversion styling', () => {
    const { container } = render(<Terminal state={{ ...base, failed: true }} />)
    expect(container.querySelector('[data-terminal-state="failed"]')).not.toBeNull()
  })

  it('calls onRetry when retry is pressed', () => {
    const onRetry = vi.fn()
    const { getByRole } = render(<Terminal state={{ ...base, failed: true }} onRetry={onRetry} />)
    fireEvent.click(getByRole('button', { name: /RETRY/i }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('shows an input when the runner is awaiting a field', () => {
    const { getByLabelText } = render(
      <Terminal state={{ ...base, awaiting: 'EMAIL' }} onSubmit={() => {}} />,
    )
    expect(getByLabelText('EMAIL')).toBeTruthy()
  })

  it('submits the typed value and clears the field', () => {
    const onSubmit = vi.fn()
    const { getByLabelText } = render(
      <Terminal state={{ ...base, awaiting: 'NAME' }} onSubmit={onSubmit} />,
    )
    const input = getByLabelText('NAME') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'Sandeep' } })
    fireEvent.submit(input.closest('form')!)
    expect(onSubmit).toHaveBeenCalledWith('Sandeep')
    expect(input.value).toBe('')
  })

  it('does not submit an empty value', () => {
    const onSubmit = vi.fn()
    const { getByLabelText } = render(
      <Terminal state={{ ...base, awaiting: 'NAME' }} onSubmit={onSubmit} />,
    )
    fireEvent.submit((getByLabelText('NAME') as HTMLInputElement).closest('form')!)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('hides the caret once the run is done', () => {
    const { container } = render(<Terminal state={{ ...base, done: true }} />)
    expect(container.querySelector('[data-caret]')).toBeNull()
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/ui/terminal/Terminal.test.tsx`
Expected: FAIL — cannot resolve `./Terminal`.

- [ ] **Step 3: Write the terminal**

`src/ui/terminal/Terminal.tsx`:

```tsx
'use client'
import { useState } from 'react'
import type { Line, RunnerState } from './runtime'

const CELLS = 10

function LineRow({ line }: { line: Line }) {
  if (line.kind === 'progress') {
    const pct = line.pct ?? 0
    const filled = Math.round(pct * CELLS)
    return (
      <p className="text-ramp-7">
        <span className="text-ramp-3">[</span>
        {'#'.repeat(filled)}
        {'-'.repeat(CELLS - filled)}
        <span className="text-ramp-3">]</span>
        <span className="ml-3 tabular-nums">{Math.round(pct * 100)}%</span>
        <span className="ml-4 text-ramp-5">{line.text}</span>
      </p>
    )
  }

  const tone =
    line.kind === 'cmd' ? 'text-ramp-8'
    : line.kind === 'ok' ? 'text-ramp-8'
    : line.kind === 'fail' ? 'text-ramp-8'
    : 'text-ramp-5'

  return (
    <p className={tone}>
      {line.kind === 'ok' && <span className="mr-3 text-ramp-6">&#10003;</span>}
      {line.kind === 'fail' && <span className="mr-3">&#10007;</span>}
      {line.text}
    </p>
  )
}

type Props = {
  state: RunnerState
  onSubmit?: (value: string) => void
  onRetry?: () => void
}

/**
 * Renders runtime state. Failure is signalled by inversion - the loudest
 * available signal in a monochrome system, reserved for this and nothing else
 * (spec section 5).
 */
export function Terminal({ state, onSubmit, onRetry }: Props) {
  const [value, setValue] = useState('')
  const [logsOpen, setLogsOpen] = useState(false)

  return (
    <div
      data-terminal-state={state.failed ? 'failed' : state.done ? 'done' : 'running'}
      className={`w-full border font-mono text-[12px] leading-[1.9] transition-colors duration-200 ${
        state.failed
          ? 'animate-[jitter_120ms_steps(2)_1] border-ramp-8 bg-ramp-8 text-ramp-0'
          : 'border-ramp-2 bg-ramp-1/70 text-ramp-6'
      }`}
    >
      <div className="flex items-center gap-2 border-b border-ramp-2 px-4 py-2.5">
        <span className="text-[10px] tracking-[0.24em] text-ramp-4">TERMINAL</span>
      </div>

      <div className="max-h-[56vh] overflow-y-auto px-4 py-4">
        {state.lines.map((line, i) => (
          <LineRow key={`${i}-${line.text}`} line={line} />
        ))}

        {state.awaiting && onSubmit && (
          <form
            className="mt-2 flex items-center gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              if (!value.trim()) return
              onSubmit(value.trim())
              setValue('')
            }}
          >
            <label htmlFor="term-in" className="text-ramp-8">
              {state.awaiting}
            </label>
            <span className="text-ramp-3">&gt;</span>
            <input
              id="term-in"
              aria-label={state.awaiting}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoComplete="off"
              className="flex-1 bg-transparent text-ramp-8 outline-none"
            />
          </form>
        )}

        {!state.done && !state.awaiting && !state.failed && (
          <span
            data-caret
            className="mt-1 inline-block h-[1.1em] w-[0.55em] animate-[breathe_1.1s_steps(2)_infinite] bg-ramp-7 align-middle"
          />
        )}
      </div>

      {state.failed && (
        <div className="border-t border-ramp-0/20 px-4 py-3">
          <p className="mb-3 text-[11px] tracking-[0.2em]">DEPLOYMENT ABORTED</p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="border border-ramp-0 px-4 py-2 text-[10px] tracking-[0.22em]"
            >
              [ RETRY ]
            </button>
            <button
              type="button"
              onClick={() => setLogsOpen((v) => !v)}
              className="border border-ramp-0/40 px-4 py-2 text-[10px] tracking-[0.22em]"
            >
              [ VIEW LOGS ]
            </button>
          </div>
          {logsOpen && (
            <pre className="mt-4 whitespace-pre-wrap text-[11px] leading-[1.8]">
              {state.lines.map((l) => l.text).join('\n')}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}
```

Append to `src/app/globals.css`:

```css
/* Failure jitter - two frames, then still. Reserved for the failed state. */
@keyframes jitter {
  0%   { transform: translateX(-2px); }
  100% { transform: translateX(0); }
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/ui/terminal/Terminal.test.tsx`
Expected: PASS, 9 tests.

- [ ] **Step 5: Write the driver hook**

`src/ui/terminal/useRunner.ts`:

```ts
'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createRunner, type RunnerState, type Step } from './runtime'
import { TIMING } from '@/design/tokens'

type Opts = {
  /** 'raf' self-drives on a frame loop; 'manual' is advanced by the caller. */
  drive: 'raf' | 'manual'
  /** Start advancing only once this is true. */
  active?: boolean
  /** Auto-clear a failure after this delay so inaction never traps a visitor. */
  autoRetryMs?: number | null
}

export function useRunner(script: readonly Step[], opts: Opts) {
  const runner = useRef(createRunner(script))
  const [state, setState] = useState<RunnerState>(runner.current.state())

  const advance = useCallback((dt: number) => {
    setState(runner.current.advance(dt))
  }, [])

  const submit = useCallback((v: string) => {
    runner.current.submit(v)
    setState(runner.current.state())
  }, [])

  const retry = useCallback(() => {
    runner.current.retry()
    setState(runner.current.state())
  }, [])

  const reset = useCallback(() => {
    runner.current.reset()
    setState(runner.current.state())
  }, [])

  // Self-driving loop.
  useEffect(() => {
    if (opts.drive !== 'raf' || opts.active === false) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      advance(now - last)
      last = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [advance, opts.drive, opts.active])

  // Source spec section 21 requires a retry affordance; spec section 6 requires
  // that ignoring it never stalls the narrative.
  useEffect(() => {
    if (!state.failed) return
    const ms = opts.autoRetryMs ?? TIMING.autoRetryMs
    if (ms === null) return
    const id = setTimeout(retry, ms)
    return () => clearTimeout(id)
  }, [state.failed, retry, opts.autoRetryMs])

  return { state, advance, submit, retry, reset }
}
```

- [ ] **Step 6: Run the full suite**

Run: `npm test`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/ui/terminal/
git commit -m "feat: terminal UI with inversion failure state and auto-retry driver"
```

---

## Task 24: Act 13 — Deploy, live project, health status

Source spec section 43 ranks this Priority 1. It is the most important interaction in the portfolio.

**Files:**
- Create: `src/acts/13-deploy/index.tsx`, `src/ui/HealthPanel.tsx`
- Modify: `src/acts/index.tsx`
- Test: `src/ui/HealthPanel.test.tsx`, `e2e/deploy.spec.ts`

**Interfaces:**
- Consumes: `useRunner`, `Terminal`, `scripts`, `projects`, `healthStatus`, `useActProgress`, `ActShell`
- Produces: `<Act13Deploy />`, `<HealthPanel />`

- [ ] **Step 1: Write the failing test**

`src/ui/HealthPanel.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { HealthPanel } from './HealthPanel'
import { healthStatus } from '@/content/content'

beforeEach(cleanup)

describe('HealthPanel', () => {
  it('lists every monitored service', () => {
    const { container } = render(<HealthPanel />)
    for (const row of healthStatus) expect(container.textContent).toContain(row.label)
  })

  it('shows each status', () => {
    const { container } = render(<HealthPanel />)
    expect(container.textContent).toContain('ONLINE')
  })

  it('states that figures are static rather than implying live monitoring', () => {
    const { container } = render(<HealthPanel />)
    expect(container.textContent).toContain('STATIC')
  })

  it('marks online rows for the breathing live state', () => {
    const { container } = render(<HealthPanel />)
    expect(container.querySelectorAll('[data-live="true"]').length).toBe(
      healthStatus.filter(r => r.status === 'ONLINE').length,
    )
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/ui/HealthPanel.test.tsx`
Expected: FAIL — cannot resolve `./HealthPanel`.

- [ ] **Step 3: Write the health panel**

`src/ui/HealthPanel.tsx`:

```tsx
'use client'
import { healthStatus } from '@/content/content'

/**
 * Source section 23. Real health polling is out of scope (spec section 12), so
 * the panel states plainly that these figures are static. Presenting fabricated
 * live monitoring would be the same dishonesty section 21 forbids for deploys.
 */
export function HealthPanel() {
  return (
    <div className="border border-ramp-2 bg-ramp-1/70 p-6 font-mono text-[11px]">
      <p className="tracking-[0.24em] text-ramp-5">LIVE STATUS</p>

      <ul className="mt-5 space-y-2.5">
        {healthStatus.map((row) => {
          const live = row.status === 'ONLINE'
          return (
            <li key={row.label} className="flex items-center justify-between gap-10">
              <span className="flex items-center gap-3">
                <span
                  data-live={live}
                  className={
                    live
                      ? 'inline-block h-1.5 w-1.5 animate-[breathe_2.4s_ease-in-out_infinite] rounded-full bg-ramp-8'
                      : 'inline-block h-1.5 w-1.5 rounded-full bg-ramp-3'
                  }
                />
                <span className="tracking-[0.18em] text-ramp-6">{row.label}</span>
              </span>
              <span className={live ? 'text-ramp-8' : 'text-ramp-4'}>{row.status}</span>
            </li>
          )
        })}
      </ul>

      <p className="mt-6 border-t border-ramp-2 pt-4 text-[10px] tracking-[0.18em] text-ramp-3">
        STATIC &mdash; NOT POLLED
      </p>
    </div>
  )
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/ui/HealthPanel.test.tsx`
Expected: PASS, 4 tests.

- [ ] **Step 5: Write the act**

`src/acts/13-deploy/index.tsx`:

```tsx
'use client'
import { useEffect } from 'react'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { useRunner } from '@/ui/terminal/useRunner'
import { Terminal } from '@/ui/terminal/Terminal'
import { HealthPanel } from '@/ui/HealthPanel'
import { scripts, projects } from '@/content/content'

/**
 * Source sections 19-23, 27. The sequence is stepped by scroll: the visitor
 * drives the deployment, which is why this is the act with the most scroll
 * length in the registry.
 */
export function Act13Deploy() {
  const p = useActProgress('13-deploy')
  const { state, advance, retry } = useRunner(scripts.deploy, { drive: 'manual' })

  // Scroll is the clock. Each frame advances the runner in proportion to how
  // far the visitor has moved, so scrolling back does not rewind the log - a
  // deployment that un-deployed itself would read as fake.
  useEffect(() => {
    advance(p * 260)
  }, [p, advance])

  const online = state.done
  const liveUrl = projects[0].liveUrl

  return (
    <ActShell actId="13-deploy" complete={online}>
      <div className="sticky top-0 flex h-screen items-center">
        <div className="mx-auto grid w-[min(92vw,68rem)] gap-10 lg:grid-cols-[1.6fr_1fr]">
          <Terminal state={state} onRetry={retry} />

          <div className="flex flex-col gap-8">
            <HealthPanel />

            {/* Success by subtraction: the surrounding UI dims and this holds
                full luminance (spec section 5). Nothing turns green. */}
            <div
              className={`border p-8 transition-all duration-700 ${
                online ? 'border-ramp-4 bg-ramp-1' : 'border-ramp-2 opacity-30'
              }`}
            >
              <p className="font-mono text-[11px] tracking-[0.28em] text-ramp-8">
                <span className="mr-3 inline-block animate-[breathe_2.4s_ease-in-out_infinite]">
                  &#9679;
                </span>
                {online ? 'SYSTEM ONLINE' : 'AWAITING DEPLOYMENT'}
              </p>

              {online && (
                liveUrl ? (
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="open"
                    className="mt-8 inline-block border border-ramp-8 px-6 py-3 font-mono text-[11px] tracking-[0.22em] text-ramp-8 transition-colors hover:bg-ramp-8 hover:text-ramp-0"
                  >
                    OPEN LIVE PROJECT &#8599;
                  </a>
                ) : (
                  <p className="mt-8 font-mono text-[10px] tracking-[0.2em] text-ramp-4">
                    LIVE URL PENDING &mdash; TODO:ASSET
                  </p>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 6: Register it**

In `src/acts/index.tsx`, render `<Act13Deploy />` after `<Act12BuildLog />`.

- [ ] **Step 7: Write the E2E test for the signature moment**

`e2e/deploy.spec.ts`:

```ts
import { test, expect } from '@playwright/test'

test('deploy fails, then succeeds on retry, then offers the live project', async ({ page }) => {
  await page.goto('/')
  const act = page.locator('[data-act="13-deploy"]')
  await act.scrollIntoViewIfNeeded()

  const terminal = page.locator('[data-terminal-state]')

  // Scroll through the act in steps so the runner advances.
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400)

  // The failure is canon: it must actually appear.
  await expect(terminal).toHaveAttribute('data-terminal-state', 'failed', { timeout: 15_000 })
  await expect(page.getByText('DEPLOYMENT ABORTED')).toBeVisible()

  await page.getByRole('button', { name: /RETRY/i }).click()

  for (let i = 0; i < 20; i++) await page.mouse.wheel(0, 400)

  await expect(page.getByText('APPLICATION ONLINE')).toBeVisible({ timeout: 20_000 })
  await expect(act).toHaveAttribute('data-act-state', 'complete')
})

test('failure clears itself if the visitor never clicks retry', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-act="13-deploy"]').scrollIntoViewIfNeeded()
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400)

  const terminal = page.locator('[data-terminal-state]')
  await expect(terminal).toHaveAttribute('data-terminal-state', 'failed', { timeout: 15_000 })

  // Auto-retry fires after 4s, so inaction never traps a visitor.
  await expect(terminal).not.toHaveAttribute('data-terminal-state', 'failed', { timeout: 10_000 })
})

test('health panel does not claim to be live-polled', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-act="13-deploy"]').scrollIntoViewIfNeeded()
  await expect(page.getByText('STATIC')).toBeVisible()
})
```

- [ ] **Step 8: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: act 13 scroll-driven deployment with canon failure and live handoff"
```

---

## Task 25: Act 14 — The machine and server rack

**Files:**
- Create: `src/three/scenes/MachineScene.tsx`, `src/acts/14-machine/index.tsx`, `src/acts/14-machine/units.ts`
- Modify: `src/acts/index.tsx`
- Test: `src/acts/14-machine/units.test.ts`

**Interfaces:**
- Consumes: `clamp01`, `useSceneLifecycle`, `disposeObject`, `getActProgress`, `RAMP`
- Produces: `UNITS: { id: string; y: number; activatesAt: number }[]`, `activeUnits(progress: number): string[]`, `<MachineScene />`, `<Act14Machine />`

- [ ] **Step 1: Write the failing test**

`src/acts/14-machine/units.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { UNITS, activeUnits } from './units'

describe('machine units', () => {
  it('carries the five rack units from the source spec', () => {
    expect(UNITS.map(u => u.id)).toEqual(['API', 'BACKEND', 'DATABASE', 'CACHE', 'AI'])
  })

  it('stacks units downward', () => {
    for (let i = 1; i < UNITS.length; i++) {
      expect(UNITS[i].y).toBeLessThan(UNITS[i - 1].y)
    }
  })

  it('activates units in order as scroll advances', () => {
    for (let i = 1; i < UNITS.length; i++) {
      expect(UNITS[i].activatesAt).toBeGreaterThan(UNITS[i - 1].activatesAt)
    }
  })

  it('has nothing active at the start', () => {
    expect(activeUnits(0)).toEqual([])
  })

  it('has everything active at the end', () => {
    expect(activeUnits(1)).toHaveLength(UNITS.length)
  })

  it('activates monotonically', () => {
    let prev = -1
    for (let p = 0; p <= 1; p += 0.02) {
      const n = activeUnits(p).length
      expect(n).toBeGreaterThanOrEqual(prev)
      prev = n
    }
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/14-machine`
Expected: FAIL — cannot resolve `./units`.

- [ ] **Step 3: Write the units**

`src/acts/14-machine/units.ts`:

```ts
import { clamp01 } from '@/scroll/progress'

/**
 * Source sections 24 and 26 combined: the rack IS the machine, seen from the
 * front. Components activate one at a time as the camera approaches.
 */
export const UNITS = [
  { id: 'API',      y: 3.0,  activatesAt: 0.18 },
  { id: 'BACKEND',  y: 1.5,  activatesAt: 0.34 },
  { id: 'DATABASE', y: 0.0,  activatesAt: 0.50 },
  { id: 'CACHE',    y: -1.5, activatesAt: 0.66 },
  { id: 'AI',       y: -3.0, activatesAt: 0.82 },
] as const

export function activeUnits(progress: number): string[] {
  const p = clamp01(progress)
  return UNITS.filter((u) => p >= u.activatesAt).map((u) => u.id)
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/14-machine`
Expected: PASS, 6 tests.

- [ ] **Step 5: Write the scene**

`src/three/scenes/MachineScene.tsx`:

```tsx
'use client'
import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { UNITS } from '@/acts/14-machine/units'
import { disposeObject } from '@/three/lib/dispose'
import { getActProgress } from '@/scroll/store'
import { RAMP } from '@/design/tokens'

function Rack() {
  const group = useRef<THREE.Group>(null)
  const { scene } = useThree()

  useEffect(() => () => { disposeObject(scene) }, [scene])

  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    const p = getActProgress('14-machine')
    const k = 1 - Math.exp(-4 * dt)

    UNITS.forEach((unit, i) => {
      const slot = g.children[i] as THREE.Mesh
      if (!slot) return
      const mat = slot.material as THREE.MeshBasicMaterial
      const on = p >= unit.activatesAt
      // Activation is luminance, not colour.
      const target = on ? 0.9 : 0.16
      mat.opacity += (target - mat.opacity) * k
    })

    // Camera moves closer as the visitor scrolls (source section 26).
    const targetZ = 15 - p * 5
    state.camera.position.z += (targetZ - state.camera.position.z) * k
  })

  return (
    <group ref={group}>
      {UNITS.map((unit) => (
        <mesh key={unit.id} position={[0, unit.y, 0]}>
          <boxGeometry args={[7, 1.15, 2.4]} />
          <meshBasicMaterial color={RAMP[7]} transparent opacity={0.16} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

export default function MachineScene() {
  return (
    <Canvas camera={{ position: [4, 1, 15], fov: 42 }} dpr={[1, 1.75]} gl={{ alpha: true }}>
      <fog attach="fog" args={[RAMP[0], 12, 34]} />
      <Rack />
    </Canvas>
  )
}
```

- [ ] **Step 6: Write the act**

`src/acts/14-machine/index.tsx`:

```tsx
'use client'
import dynamic from 'next/dynamic'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { useSceneLifecycle } from '@/three/lib/useSceneLifecycle'
import { UNITS, activeUnits } from './units'

const MachineScene = dynamic(() => import('@/three/scenes/MachineScene'), { ssr: false })

export function Act14Machine() {
  const p = useActProgress('14-machine')
  const { mounted, ref } = useSceneLifecycle()
  const active = new Set(activeUnits(p))

  return (
    <ActShell actId="14-machine" complete={active.size === UNITS.length}>
      <div ref={ref} className="sticky top-0 h-screen">
        {mounted && <MachineScene />}

        <ul className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 space-y-[1.45rem]">
          {UNITS.map((u) => (
            <li
              key={u.id}
              className={`flex items-center gap-4 font-mono text-[11px] tracking-[0.24em] transition-colors duration-500 ${
                active.has(u.id) ? 'text-ramp-8' : 'text-ramp-3'
              }`}
            >
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  active.has(u.id)
                    ? 'animate-[breathe_2.4s_ease-in-out_infinite] bg-ramp-8'
                    : 'bg-ramp-3'
                }`}
              />
              {u.id}
            </li>
          ))}
        </ul>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 7: Register it**

In `src/acts/index.tsx`, render `<Act14Machine />` after `<Act13Deploy />`.

- [ ] **Step 8: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: act 14 server rack machine with luminance-based activation"
```

---

## Task 26: Act 15 — Technology field

**Files:**
- Create: `src/three/scenes/TechFieldScene.tsx`, `src/acts/15-tech-field/index.tsx`
- Modify: `src/acts/index.tsx`
- Test: `src/acts/15-tech-field/index.test.tsx`

**Interfaces:**
- Consumes: `stack`, `identity` from `@/content/content`; `useSceneLifecycle`; `ActShell`
- Produces: `<TechFieldScene />`, `<Act15TechField />`

- [ ] **Step 1: Write the failing test**

`src/acts/15-tech-field/index.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { Act15TechField } from './index'
import { useScrollStore } from '@/scroll/store'
import { stack, identity } from '@/content/content'

beforeEach(() => {
  cleanup()
  useScrollStore.setState({ scrollY: 0, viewportH: 1000, ranges: {} })
  globalThis.ResizeObserver = class {
    observe() {} ; unobserve() {} ; disconnect() {}
  } as never
  globalThis.IntersectionObserver = class {
    observe() {} ; unobserve() {} ; disconnect() {}
  } as never
})

describe('Act15TechField', () => {
  it('names every technology in the stack', () => {
    const { container } = render(<Act15TechField />)
    for (const t of stack) expect(container.textContent).toContain(t)
  })

  it('places the identity at the centre of the field', () => {
    const { container } = render(<Act15TechField />)
    expect(container.textContent).toContain(identity.name)
  })

  it('renders technologies as a list rather than a decorative blob', () => {
    const { container } = render(<Act15TechField />)
    expect(container.querySelectorAll('li').length).toBe(stack.length)
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/15-tech-field`
Expected: FAIL — cannot resolve `./index`.

- [ ] **Step 3: Write the act**

The field is DOM rather than WebGL: the nodes are text that must stay crisp and selectable, and source section 25 asks only that they float around the identity and respond to hover. A WebGL text field would cost a scene and lose legibility for nothing.

`src/acts/15-tech-field/index.tsx`:

```tsx
'use client'
import { ActShell } from '@/acts/ActShell'
import { useActProgress } from '@/scroll/useActProgress'
import { stack, identity } from '@/content/content'

export function Act15TechField() {
  const p = useActProgress('15-tech-field')

  return (
    <ActShell actId="15-tech-field" complete={p >= 0.7}>
      <div className="sticky top-0 h-screen [perspective:1100px]">
        <p className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-grotesk text-[clamp(1.2rem,3vw,2.2rem)] tracking-[-0.02em] text-ramp-8">
          {identity.name}
        </p>

        <ul className="absolute inset-0">
          {stack.map((tech, i) => {
            // Golden-angle ring placement: deterministic, evenly spread, and
            // clear of the centre where the identity sits.
            const a = i * 2.399963
            const r = 0.4 + 0.42 * Math.sqrt((i + 0.5) / stack.length)
            const x = 50 + Math.cos(a) * r * 60
            const y = 50 + Math.sin(a) * r * 52
            const depth = 0.35 + ((i * 5) % 4) * 0.22

            return (
              <li
                key={tech}
                className="group absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-mono text-[11px] tracking-[0.2em] text-ramp-4 transition-all duration-500 hover:text-ramp-8"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  opacity: Math.min(1, p * 2.2),
                  transform: `translate(-50%, -50%) translateZ(${(depth - 0.6) * 120}px)`,
                }}
              >
                {tech}
                {/* Hover brings the node toward the viewer and reveals more. */}
                <span className="pointer-events-none ml-3 text-[9px] tracking-[0.18em] text-ramp-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  IN USE
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/15-tech-field`
Expected: PASS, 3 tests.

- [ ] **Step 5: Register it**

In `src/acts/index.tsx`, render `<Act15TechField />` after `<Act14Machine />`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: act 15 technology field as crisp DOM text with CSS depth"
```

---

## Task 27: Act 16 — Field notes and contact

**Files:**
- Create: `src/acts/16-notes-contact/index.tsx`
- Modify: `src/acts/index.tsx`
- Test: `src/acts/16-notes-contact/index.test.tsx`

**Interfaces:**
- Consumes: `fieldNotes`, `links`, `identity`, `scripts`; `useRunner`; `Terminal`; `ActShell`
- Produces: `<Act16NotesContact />`

- [ ] **Step 1: Write the failing test**

`src/acts/16-notes-contact/index.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, cleanup, fireEvent } from '@testing-library/react'
import { Act16NotesContact } from './index'
import { useScrollStore } from '@/scroll/store'
import { fieldNotes, identity, links } from '@/content/content'

beforeEach(() => {
  cleanup()
  useScrollStore.setState({ scrollY: 0, viewportH: 1000, ranges: {} })
  globalThis.ResizeObserver = class {
    observe() {} ; unobserve() {} ; disconnect() {}
  } as never
})

describe('Act16NotesContact', () => {
  it('renders the field notes heading and every note', () => {
    const { container } = render(<Act16NotesContact />)
    expect(container.textContent).toContain('FIELD NOTES')
    for (const n of fieldNotes) expect(container.textContent).toContain(n.title)
  })

  it('renders unlinked notes as plain text rather than dead links', () => {
    const { container } = render(<Act16NotesContact />)
    const noteLinks = [...container.querySelectorAll('a')].map(a => a.textContent ?? '')
    expect(noteLinks.some(t => t.includes(fieldNotes[0].title))).toBe(false)
  })

  it('offers an accessible contact form alongside the terminal', () => {
    const { getByLabelText } = render(<Act16NotesContact />)
    expect(getByLabelText(/name/i)).toBeTruthy()
    expect(getByLabelText(/email/i)).toBeTruthy()
    expect(getByLabelText(/message/i)).toBeTruthy()
  })

  it('closes on the minimal identity statement', () => {
    const { container } = render(<Act16NotesContact />)
    expect(container.textContent).toContain(identity.closing)
    expect(container.textContent).toContain(identity.role)
  })

  it('links to all four destinations', () => {
    const { container } = render(<Act16NotesContact />)
    const hrefs = [...container.querySelectorAll('a')].map(a => a.getAttribute('href'))
    for (const url of Object.values(links)) expect(hrefs).toContain(url)
  })

  it('opens external links safely', () => {
    const { container } = render(<Act16NotesContact />)
    for (const a of container.querySelectorAll('a[target="_blank"]')) {
      expect(a.getAttribute('rel')).toContain('noreferrer')
    }
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/acts/16-notes-contact`
Expected: FAIL — cannot resolve `./index`.

- [ ] **Step 3: Write the act**

`src/acts/16-notes-contact/index.tsx`:

```tsx
'use client'
import { ActShell } from '@/acts/ActShell'
import { useRunner } from '@/ui/terminal/useRunner'
import { Terminal } from '@/ui/terminal/Terminal'
import { fieldNotes, identity, links, scripts } from '@/content/content'

const SOCIALS = [
  { label: 'GITHUB', href: links.github },
  { label: 'LINKEDIN', href: links.linkedin },
  { label: 'MEDIUM', href: links.medium },
  { label: 'EMAIL', href: links.email },
]

/**
 * Source sections 32-35. Deliberately 2D: a palate-cleanser after the 3D acts,
 * with the serif confined here so the contrast is structural rather than merely
 * "fewer animations".
 */
export function Act16NotesContact() {
  const { state, submit } = useRunner(scripts.contact, { drive: 'raf' })

  return (
    <ActShell actId="16-notes-contact" complete>
      {/* FIELD NOTES */}
      <div className="mx-auto w-[min(92vw,56rem)] py-32">
        <h2 className="font-mono text-[11px] tracking-[0.34em] text-ramp-6">FIELD NOTES</h2>

        <ul className="mt-14">
          {fieldNotes.map((note) => (
            <li key={note.n} className="border-t border-ramp-2 last:border-b">
              <div className="grid grid-cols-[3rem_1fr] gap-4 py-8">
                <span className="font-mono text-[11px] text-ramp-4">{note.n}</span>
                {note.url ? (
                  <a
                    href={note.url}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="view"
                    className="font-serif text-[clamp(1.2rem,2.6vw,1.9rem)] text-ramp-7 underline-offset-[6px] hover:underline"
                  >
                    {note.title}
                  </a>
                ) : (
                  // TODO:ASSET - a URL turns this into a link with no code change.
                  <span className="font-serif text-[clamp(1.2rem,2.6vw,1.9rem)] text-ramp-5">
                    {note.title}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* CONTACT TERMINAL */}
      <div className="mx-auto w-[min(92vw,56rem)] pb-32">
        <div className="grid gap-10 lg:grid-cols-2">
          <Terminal state={state} onSubmit={submit} />

          {/* Source section 33 requires an accessible form as well as the
              terminal. This is the real one; the terminal is the performance. */}
          <form
            className="space-y-6"
            action={links.email}
            method="post"
            encType="text/plain"
          >
            <div>
              <label htmlFor="c-name" className="font-mono text-[10px] tracking-[0.22em] text-ramp-5">
                NAME
              </label>
              <input
                id="c-name"
                name="name"
                required
                className="mt-2 w-full border-b border-ramp-2 bg-transparent py-2 font-mono text-[12px] text-ramp-7 outline-none focus:border-ramp-6"
              />
            </div>
            <div>
              <label htmlFor="c-email" className="font-mono text-[10px] tracking-[0.22em] text-ramp-5">
                EMAIL
              </label>
              <input
                id="c-email"
                name="email"
                type="email"
                required
                className="mt-2 w-full border-b border-ramp-2 bg-transparent py-2 font-mono text-[12px] text-ramp-7 outline-none focus:border-ramp-6"
              />
            </div>
            <div>
              <label htmlFor="c-message" className="font-mono text-[10px] tracking-[0.22em] text-ramp-5">
                MESSAGE
              </label>
              <textarea
                id="c-message"
                name="message"
                rows={4}
                required
                className="mt-2 w-full resize-none border-b border-ramp-2 bg-transparent py-2 font-mono text-[12px] text-ramp-7 outline-none focus:border-ramp-6"
              />
            </div>
            <button
              type="submit"
              className="border border-ramp-4 px-6 py-3 font-mono text-[10px] tracking-[0.22em] text-ramp-7 transition-colors hover:border-ramp-8 hover:text-ramp-8"
            >
              SEND
            </button>
          </form>
        </div>
      </div>

      {/* FINAL SCREEN - deliberately minimal, no animation (source section 35) */}
      <div className="flex min-h-screen flex-col items-center justify-center gap-8">
        <h2 className="font-grotesk text-[clamp(1.8rem,6vw,4.5rem)] tracking-[-0.03em] text-ramp-8">
          {identity.name}
        </h2>
        <p className="font-mono text-[11px] tracking-[0.32em] text-ramp-5">{identity.role}</p>
        <p className="mt-6 font-mono text-[11px] tracking-[0.24em] text-ramp-6">
          {identity.closing}
        </p>

        <ul className="mt-16 flex flex-wrap justify-center gap-x-10 gap-y-4">
          {SOCIALS.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                target="_blank"
                rel="noreferrer"
                data-cursor="view"
                className="font-mono text-[10px] tracking-[0.24em] text-ramp-5 underline-offset-8 transition-colors hover:text-ramp-8 hover:underline"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </ActShell>
  )
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/acts/16-notes-contact`
Expected: PASS, 6 tests.

- [ ] **Step 5: Register it**

In `src/acts/index.tsx`, render `<Act16NotesContact />` after `<Act15TechField />`. This completes the sixteen acts.

- [ ] **Step 6: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: act 16 field notes, contact terminal and the minimal closing screen"
```

---

## Task 28: Contextual cursor and the developer easter egg

**Files:**
- Create: `src/ui/Cursor.tsx`, `src/ui/EasterEgg.tsx`
- Modify: `src/app/page.tsx`
- Test: `src/ui/Cursor.test.tsx`, `src/ui/EasterEgg.test.tsx`

**Interfaces:**
- Consumes: `scripts.eggCommands`, `links`, `stack`, `projects`, `experience`
- Produces: `<Cursor />`, `<EasterEgg />`, `cursorLabel(kind: string | null): string | null`

- [ ] **Step 1: Write the failing test**

`src/ui/Cursor.test.tsx`:

```tsx
import { describe, it, expect } from 'vitest'
import { cursorLabel } from './Cursor'

describe('cursorLabel', () => {
  it('labels project targets', () => {
    expect(cursorLabel('view')).toBe('VIEW')
  })
  it('labels live deployment targets', () => {
    expect(cursorLabel('open')).toBe('OPEN')
  })
  it('labels source targets', () => {
    expect(cursorLabel('code')).toBe('CODE')
  })
  it('shows no label over ordinary content', () => {
    expect(cursorLabel(null)).toBeNull()
    expect(cursorLabel('unknown')).toBeNull()
  })
})
```

`src/ui/EasterEgg.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, cleanup, fireEvent } from '@testing-library/react'
import { EasterEgg } from './EasterEgg'

beforeEach(cleanup)

describe('EasterEgg', () => {
  it('is closed by default so it never interferes with navigation', () => {
    const { container } = render(<EasterEgg />)
    expect(container.querySelector('[data-egg]')).toBeNull()
  })

  it('opens on ctrl+backtick', () => {
    const { container } = render(<EasterEgg />)
    fireEvent.keyDown(window, { key: '`', ctrlKey: true })
    expect(container.querySelector('[data-egg]')).not.toBeNull()
  })

  it('closes on escape', () => {
    const { container } = render(<EasterEgg />)
    fireEvent.keyDown(window, { key: '`', ctrlKey: true })
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(container.querySelector('[data-egg]')).toBeNull()
  })

  it('lists every command in response to help', () => {
    const { container, getByLabelText } = render(<EasterEgg />)
    fireEvent.keyDown(window, { key: '`', ctrlKey: true })
    const input = getByLabelText('command') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'help' } })
    fireEvent.submit(input.closest('form')!)
    expect(container.textContent).toContain('projects')
    expect(container.textContent).toContain('experience')
  })

  it('reports unknown commands rather than failing silently', () => {
    const { container, getByLabelText } = render(<EasterEgg />)
    fireEvent.keyDown(window, { key: '`', ctrlKey: true })
    const input = getByLabelText('command') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'sudo rm -rf' } })
    fireEvent.submit(input.closest('form')!)
    expect(container.textContent).toContain('command not found')
  })
})
```

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run src/ui/Cursor.test.tsx src/ui/EasterEgg.test.tsx`
Expected: FAIL — modules not found.

- [ ] **Step 3: Write the cursor**

`src/ui/Cursor.tsx`:

```tsx
'use client'
import { useEffect, useState } from 'react'

const LABELS: Record<string, string> = { view: 'VIEW', open: 'OPEN', code: 'CODE' }

export function cursorLabel(kind: string | null): string | null {
  if (!kind) return null
  return LABELS[kind] ?? null
}

/**
 * Source section 30. Subtle by default; a contextual label only over targets
 * that lead somewhere. Touch devices and reduced-motion keep the native cursor.
 */
export function Cursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 })
  const [kind, setKind] = useState<string | null>(null)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || reduced) return
    setEnabled(true)

    const onMove = (e: PointerEvent) => {
      setPos({ x: e.clientX, y: e.clientY })
      const target = (e.target as HTMLElement)?.closest?.('[data-cursor]')
      setKind(target?.getAttribute('data-cursor') ?? null)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  if (!enabled) return null
  const label = cursorLabel(kind)

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-[10000] -translate-x-1/2 -translate-y-1/2"
      style={{ left: pos.x, top: pos.y }}
    >
      {label ? (
        <span className="whitespace-nowrap border border-ramp-8 bg-ramp-0 px-2.5 py-1 font-mono text-[9px] tracking-[0.2em] text-ramp-8">
          {label} &#8599;
        </span>
      ) : (
        <span className="block h-3.5 w-3.5 rounded-full border border-ramp-5" />
      )}
    </div>
  )
}
```

- [ ] **Step 4: Write the easter egg**

`src/ui/EasterEgg.tsx`:

```tsx
'use client'
import { useEffect, useState } from 'react'
import { scripts, links, stack, projects, experience } from '@/content/content'

/**
 * Source section 34. Optional, and it must not interfere with normal
 * navigation: closed by default, escape closes, and it never intercepts a
 * keystroke the page itself uses.
 */
export function EasterEgg() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [history, setHistory] = useState<string[]>([])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === '`') {
        e.preventDefault()
        setOpen((v) => !v)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!open) return null

  const run = (raw: string) => {
    const cmd = raw.trim().toLowerCase()
    const out: string[] = [`$ ${cmd}`]

    switch (cmd) {
      case 'help':
        for (const [name, meta] of Object.entries(scripts.eggCommands)) {
          out.push(`${name.padEnd(14)}${meta.description}`)
        }
        break
      case 'projects':
        for (const p of projects) out.push(`${p.n}  ${p.name}`)
        break
      case 'experience':
        for (const e of experience) out.push(`${e.n}  ${e.company} — ${e.role}`)
        break
      case 'stack':
        out.push(stack.join('  ·  '))
        break
      case 'github':
        out.push(`opening ${links.github}`)
        window.open(links.github, '_blank', 'noreferrer')
        break
      case 'contact':
        out.push(`opening ${links.email}`)
        window.open(links.email, '_blank', 'noreferrer')
        break
      default:
        out.push(`${cmd}: command not found`)
    }
    setHistory((h) => [...h, ...out])
  }

  return (
    <div
      data-egg
      className="fixed bottom-6 left-6 z-[10001] w-[min(90vw,30rem)] border border-ramp-3 bg-ramp-0 font-mono text-[11px]"
    >
      <div className="max-h-[40vh] overflow-y-auto px-4 py-3 leading-[1.9] text-ramp-6">
        {history.length === 0 && <p className="text-ramp-4">type help</p>}
        {history.map((line, i) => (
          <p key={`${i}-${line}`} className="whitespace-pre-wrap">{line}</p>
        ))}
      </div>

      <form
        className="flex items-center gap-2 border-t border-ramp-2 px-4 py-2.5"
        onSubmit={(e) => {
          e.preventDefault()
          if (!value.trim()) return
          run(value)
          setValue('')
        }}
      >
        <span className="text-ramp-4">$</span>
        <input
          aria-label="command"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
          autoComplete="off"
          className="flex-1 bg-transparent text-ramp-8 outline-none"
        />
      </form>
    </div>
  )
}
```

- [ ] **Step 5: Run the tests and make sure they pass**

Run: `npx vitest run src/ui/Cursor.test.tsx src/ui/EasterEgg.test.tsx`
Expected: PASS, 9 tests.

- [ ] **Step 6: Mount both**

In `src/app/page.tsx`, add `<Cursor />` and `<EasterEgg />` inside `<LenisProvider>`, after `<ChapterIndicator />`.

Hide the native cursor only where the custom one is active — add to `globals.css`:

```css
@media (pointer: fine) and (prefers-reduced-motion: no-preference) {
  body { cursor: none; }
  a, button, input, textarea, [role='button'] { cursor: none; }
}
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: contextual cursor and ctrl-backtick developer terminal"
```

---

## Task 29: Responsive tiers and reduced motion

**Files:**
- Create: `src/design/tier.ts`, `e2e/accessibility.spec.ts`
- Modify: `src/acts/registry.ts`, `src/acts/09-database/index.tsx`, `src/acts/10-rag/index.tsx`, `src/acts/11-git/index.tsx`, `src/acts/14-machine/index.tsx`
- Test: `src/design/tier.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces: `type Tier = 'mobile' | 'desktop'`, `useTier(): Tier`, `useReducedMotion(): boolean`, `scaleHeights(tier: Tier): void`

- [ ] **Step 1: Write the failing test**

`src/design/tier.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { heightForTier } from './tier'

describe('heightForTier', () => {
  it('leaves desktop scroll lengths unchanged', () => {
    expect(heightForTier(300, 'desktop')).toBe(300)
  })

  it('shortens mobile scroll lengths by about forty percent', () => {
    expect(heightForTier(300, 'mobile')).toBe(180)
  })

  it('never drops an act below one viewport', () => {
    expect(heightForTier(100, 'mobile')).toBe(100)
  })

  it('rounds to whole viewport units', () => {
    expect(Number.isInteger(heightForTier(250, 'mobile'))).toBe(true)
  })
})
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run src/design/tier.test.ts`
Expected: FAIL — cannot resolve `./tier`.

- [ ] **Step 3: Write the tier logic**

`src/design/tier.ts`:

```ts
'use client'
import { useEffect, useState } from 'react'

export type Tier = 'mobile' | 'desktop'

/**
 * Spec section 9: mobile is a declared tier, not a shrunken desktop. Scroll
 * distances shorten so the narrative does not become a slog on a phone.
 */
export function heightForTier(heightVh: number, tier: Tier): number {
  if (tier === 'desktop') return heightVh
  return Math.max(100, Math.round(heightVh * 0.6))
}

export function useTier(): Tier {
  const [tier, setTier] = useState<Tier>('desktop')
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)')
    const apply = () => setTier(mq.matches ? 'mobile' : 'desktop')
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])
  return tier
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => setReduced(mq.matches)
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])
  return reduced
}
```

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run src/design/tier.test.ts`
Expected: PASS, 4 tests.

- [ ] **Step 5: Apply the tier in ActShell**

In `src/acts/ActShell.tsx`, replace the inline style with tier-aware height:

```tsx
import { heightForTier, useTier } from '@/design/tier'
// ...inside the component:
const tier = useTier()
const heightVh = heightForTier(meta?.heightVh ?? 100, tier)
// ...and in the JSX:
style={{ minHeight: `${heightVh}vh` }}
```

- [ ] **Step 6: Fall back the heavy scenes on mobile**

In each of `09-database`, `10-rag`, `11-git`, and `14-machine`, gate the scene on tier. For example in `src/acts/14-machine/index.tsx`:

```tsx
import { useTier, useReducedMotion } from '@/design/tier'
// ...inside the component:
const tier = useTier()
const reduced = useReducedMotion()
const use3D = tier === 'desktop' && !reduced
// ...and in the JSX, replace `{mounted && <MachineScene />}` with:
{mounted && use3D && <MachineScene />}
```

The DOM overlay in each of those acts already carries the full information — the unit list, the stage list, the branch list — so dropping the scene leaves a complete, readable section rather than a hole. That is the static end-state the spec requires.

- [ ] **Step 7: Write the accessibility E2E test**

`e2e/accessibility.spec.ts`:

```ts
import { test, expect } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

const ACT_IDS = [
  '01-identity', '02-initialization', '03-data', '04-portrait', '05-shatter',
  '06-experience', '07-projects', '08-under-the-hood', '09-database', '10-rag',
  '11-git', '12-build-log', '13-deploy', '14-machine', '15-tech-field',
  '16-notes-contact',
]

test('every act renders under reduced motion', async ({ page }) => {
  await page.goto('/')
  for (const id of ACT_IDS) {
    const act = page.locator(`[data-act="${id}"]`)
    await act.scrollIntoViewIfNeeded()
    await expect(act).toBeVisible()
  }
})

test('no section is empty under reduced motion', async ({ page }) => {
  await page.goto('/')
  for (const id of ACT_IDS) {
    const act = page.locator(`[data-act="${id}"]`)
    await act.scrollIntoViewIfNeeded()
    const text = await act.innerText()
    expect(text.trim().length).toBeGreaterThan(0)
  }
})

test('the native cursor is retained under reduced motion', async ({ page }) => {
  await page.goto('/')
  const cursor = await page.evaluate(() => getComputedStyle(document.body).cursor)
  expect(cursor).not.toBe('none')
})
```

- [ ] **Step 8: Run both suites**

Run: `npm test && npm run e2e`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: mobile tier with shortened scroll and reduced-motion static end-states"
```

---

## Task 30: Full-journey verification and performance budget

**Files:**
- Create: `e2e/performance.spec.ts`
- Modify: `e2e/journey.spec.ts`
- Test: the E2E suite itself

**Interfaces:**
- Consumes: the assembled application
- Produces: verification that the global constraints actually hold

- [ ] **Step 1: Write the failing test**

`e2e/performance.spec.ts`:

```ts
import { test, expect } from '@playwright/test'

test('only one WebGL context exists at page load', async ({ page }) => {
  await page.goto('/')
  const canvases = await page.locator('canvas').count()
  expect(canvases).toBe(1)
})

test('WebGL contexts do not accumulate across a full scroll', async ({ page }) => {
  await page.goto('/')

  const peak = { value: 0 }
  for (let i = 0; i < 60; i++) {
    await page.mouse.wheel(0, 900)
    const n = await page.locator('canvas').count()
    peak.value = Math.max(peak.value, n)
  }

  // The identity canvas plus at most a couple of lazy scenes near the viewport.
  // A climbing count means a scene failed to unmount.
  expect(peak.value).toBeLessThanOrEqual(4)
})

test('no raw hex colour leaks outside the ramp', async ({ page }) => {
  await page.goto('/')
  const offRamp = await page.evaluate(() => {
    const RAMP = ['#0A0A0B','#141416','#1E1E21','#2C2C30','#4A4A50','#6E6E76','#9A9AA2','#C8C6C4','#F2F0ED']
    const toRgb = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16)
      const g = parseInt(hex.slice(3, 5), 16)
      const b = parseInt(hex.slice(5, 7), 16)
      return `rgb(${r}, ${g}, ${b})`
    }
    const allowed = new Set([...RAMP.map(toRgb), 'rgba(0, 0, 0, 0)'])
    const bad: string[] = []
    for (const el of Array.from(document.querySelectorAll('*')).slice(0, 600)) {
      const cs = getComputedStyle(el)
      for (const prop of ['color', 'backgroundColor', 'borderTopColor'] as const) {
        const v = cs[prop]
        if (!v || v.startsWith('rgba')) continue
        // Monochrome check: r, g and b must be within 8 of each other.
        const m = v.match(/\d+/g)
        if (!m) continue
        const [r, g, b] = m.map(Number)
        if (Math.max(r, g, b) - Math.min(r, g, b) > 8 && !allowed.has(v)) bad.push(v)
      }
    }
    return [...new Set(bad)]
  })
  expect(offRamp).toEqual([])
})

test('the production bundle stays inside the JS budget', async ({ page }) => {
  let bytes = 0
  page.on('response', async (res) => {
    if (res.url().endsWith('.js')) {
      const buf = await res.body().catch(() => null)
      if (buf) bytes += buf.byteLength
    }
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  // Uncompressed ceiling standing in for the 250KB gzipped budget; gzip on this
  // kind of payload runs roughly 3-3.5x.
  expect(bytes).toBeLessThan(900_000)
})
```

- [ ] **Step 2: Run it and record what fails**

Run: `npx playwright test e2e/performance.spec.ts`
Expected: the context and colour tests pass. If the bundle test fails, the fix is in what is imported eagerly — check that every scene under `src/three/scenes/` is reached only through `next/dynamic` with `ssr: false`, and that no act imports a scene module directly at the top level.

- [ ] **Step 3: Add the full-journey test**

Append to `e2e/journey.spec.ts`:

```ts
test('every act reaches its declared end-state across a full scroll', async ({ page }) => {
  await page.goto('/')
  const ids = [
    '01-identity', '02-initialization', '03-data', '04-portrait', '05-shatter',
    '06-experience', '07-projects', '08-under-the-hood', '09-database', '10-rag',
    '11-git', '12-build-log', '14-machine', '15-tech-field', '16-notes-contact',
  ]
  // 13-deploy is excluded here: it has its own spec because the canon failure
  // requires an interaction rather than a scroll.

  for (const id of ids) {
    const act = page.locator(`[data-act="${id}"]`)
    await act.scrollIntoViewIfNeeded()
    await page.mouse.wheel(0, 1600)
    await expect(act).toHaveAttribute('data-act-state', 'complete', { timeout: 15_000 })
  }
})

test('the chapter indicator walks all nine chapters in order', async ({ page }) => {
  await page.goto('/')
  const seen: string[] = []
  for (let i = 0; i < 90; i++) {
    const c = await page.locator('[data-chapter]').getAttribute('data-chapter')
    if (c && seen.at(-1) !== c) seen.push(c)
    await page.mouse.wheel(0, 700)
  }
  expect(seen).toEqual([
    'IDENTITY', 'EXPERIENCE', 'WORK', 'SYSTEM',
    'BUILD', 'DEPLOY', 'STACK', 'NOTES', 'CONTACT',
  ])
})
```

- [ ] **Step 4: Run the whole suite**

Run: `npm test && npm run e2e`
Expected: PASS. Every failure here is a real defect — the end-state contract is what makes the visual acts verifiable at all.

- [ ] **Step 5: Verify the static export still builds**

Run: `npm run build`
Expected: build succeeds; `out/index.html` exists.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "test: full-journey, WebGL leak, monochrome and bundle budget verification"
```

---

## Task 31: Pacing calibration

The spec names this as expected work rather than rework: sixteen acts of scroll choreography cannot be paced correctly on paper, only against the running site.

**Files:**
- Modify: `src/acts/registry.ts` (the `heightVh` values only)
- Test: `e2e/journey.spec.ts` (must continue to pass unchanged)

**Interfaces:**
- Consumes: the assembled application
- Produces: tuned `heightVh` values

- [ ] **Step 1: Run the site and scroll it end to end**

Run: `npm run dev`, then scroll the full journey at a natural reading pace. Note every act that feels wrong, using these two failure modes:

- **Too short** — the animation has not resolved before the act leaves the viewport, or copy appears while motion is still running (a spec section 7 violation).
- **Too long** — scrolling continues with nothing changing on screen for more than roughly two seconds.

- [ ] **Step 2: Record the current values**

```bash
grep -n "heightVh" src/acts/registry.ts
```

- [ ] **Step 3: Adjust in the registry only**

Change only the `heightVh` numbers in `src/acts/registry.ts`. Do not adjust easing, damping, or thresholds to fix pacing — those are per-act concerns and changing them to solve a global rhythm problem makes each act individually harder to reason about.

Guide values, from the narrative weight the spec assigns:

| Act | Floor | Ceiling | Reason |
|---|---|---|---|
| `01-identity` | 100 | 100 | One screen, calm, no choreography |
| `04-portrait` | 200 | 320 | Source section 6: revealed gradually, never immediately |
| `13-deploy` | 400 | 550 | Priority 1; the runner is stepped by scroll and must not be rushed |
| `12-build-log` | 150 | 220 | Static grid; extra length is dead scroll |
| `16-notes-contact` | 280 | 340 | Carries two chapters and the closing screen |

- [ ] **Step 4: Re-run the journey tests after each adjustment**

Run: `npm run e2e`
Expected: PASS. If `every act reaches its declared end-state` starts failing, an act was shortened below what its own completion threshold needs — raise it back or lower that act's threshold, not both.

- [ ] **Step 5: Check the pacing on a phone viewport**

Run: `npx playwright test e2e/accessibility.spec.ts` and separately open the site at 390px wide. The mobile tier applies a 0.6 multiplier on top of these values, so an act that reads well at 300vh desktop is 180vh on a phone — confirm that is still enough for its animation to resolve.

- [ ] **Step 6: Commit**

```bash
git add src/acts/registry.ts
git commit -m "tune: calibrate act scroll lengths against the running site"
```

---

## Done

At this point the sixteen acts exist, the six signature moments from source section 43 are all built, and the verification suite covers the contracts that break silently: act end-states, WebGL context leaks, monochrome discipline, the bundle budget, and reduced-motion completeness.

What remains is content, not code:

- the portrait (act 04 samples a procedural form until one arrives)
- six 3-8s clips for the build log (tiles render posters until they do)
- live and source URLs for both projects (the UI states `LINK PENDING` rather than rendering dead links)
- real social and Medium URLs

Every one of those is an edit to `src/content/content.ts`, searchable by `TODO:ASSET`.
