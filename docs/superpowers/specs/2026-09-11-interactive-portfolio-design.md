# Sandeep Sinha — Interactive Engineering Portfolio: Design

**Date:** 2026-09-11
**Status:** Approved
**Source spec:** `Sandeep Sinha — Interactive Portfolio Design & Build Specification.md` (44 sections)

---

## 1. Goal

Build the interactive engineering portfolio described in the source spec: a
scroll-driven narrative that carries the visitor through
`NOTHING → CODE → SYSTEM → BUILD → DEPLOY → LIVE`.

The site must read as *"this is how Sandeep thinks about and builds software"*,
never as *"look how many animations I can make"* (source §41). Every animation
communicates something: particles are data, nodes are services, connections are
APIs, the terminal is engineering.

Success, per source §44: within the first few minutes a visitor learns **who he
is**, **what he has built**, and **how he builds it**.

## 2. Decisions Taken

These four answers shaped everything below.

| Decision | Choice | Consequence |
|---|---|---|
| Deployment logs (§19–23) | **Simulated, scripted** | No backend. Static export. §21's "never fake success" is moot — there is no real deploy to misreport. |
| Content & assets | **Placeholder-first, central config** | Portrait, six clips, and live URLs arrive later as data edits, not code edits. |
| Scope | **Full 16-beat journey** | Every beat ships; §43's six priorities get the real 3D budget, the rest get strong 2D. |
| Visual register | **Full monochrome, no accent** | State communicated via luminance, motion, and inversion. See §5. |
| 3D architecture | **Hybrid (persistent + lazy)** | Continuity where the story needs it, lazy everywhere else. See §4. |

## 3. Foundation

### Stack

Fixed by source §38, no substitutions:

- Next.js (App Router) + TypeScript + Tailwind CSS
- React Three Fiber + drei, over Three.js
- GSAP + ScrollTrigger
- Lenis for smooth scroll
- HTML5 `<video>` for §18

No backend. `output: 'export'` produces a static bundle deployable anywhere with
no server to keep alive.

### Structure

```
src/
  app/                 page.tsx — mounts the clock, renders acts in order
  content/             content.ts — ALL copy, links, assets, log scripts
  scroll/              store.ts, useActProgress.ts, Lenis provider
  acts/                one folder per beat (01-identity … 16-contact)
  three/
    identity/          the persistent canvas (§4–§7, §11)
    scenes/            lazy set pieces (database, rag, git, machine, …)
    lib/               disposal, instancing, LOD helpers
  ui/                  terminal, chapter indicator, cursor, video tile
  design/              tokens.ts, type scale
docs/superpowers/specs/
```

### The scroll clock

Lenis emits scroll position into a Zustand store. The store holds `scrollY` plus
a registry of acts; each act registers its pixel range on mount. From that the
store derives a normalized `0 → 1` progress **per act**.

**Nothing else in the application reads `window.scrollY` directly.**

Two consumers sample that single value:

- **DOM choreography** — GSAP ScrollTrigger timelines, pinned sections, reveals
- **3D** — `useFrame` samples the store each frame for camera and particle targets

*Why one clock:* source §1 requires sections that dissolve into each other. If
DOM animation ran on ScrollTrigger's own ticker while the canvas ran an
independent lerp, the two would drift by a frame or more under load and every
transition would show a seam. One clock sampled by both makes drift
structurally impossible.

### Act contract

Every act exports `{ id, chapter, heightVh, Component }`. `page.tsx` maps over
an ordered array, so reordering the narrative means editing one array rather
than moving JSX.

**Acts are not chapters.** Source §31 specifies nine chapters while the journey
has sixteen acts, so several acts share a chapter and the indicator advances
only on chapter change:

| Chapter | Acts |
|---|---|
| 01 / IDENTITY | 01–05 |
| 02 / EXPERIENCE | 06 |
| 03 / WORK | 07 |
| 04 / SYSTEM | 08–10 |
| 05 / BUILD | 11–12 |
| 06 / DEPLOY | 13 |
| 07 / STACK | 14–15 |
| 08 / NOTES | 16 (field notes) |
| 09 / CONTACT | 16 (contact) |

Act 16 spans two chapters because §32 and §35 are one continuous 2D sequence
with a chapter boundary inside it. The indicator derives from this map, never
from hardcoded strings.

## 4. The Acts and the 3D Layer

### Beat map

The sixteen acts are the ordered realisation of source §2's section flow and
§42's user journey; those two sections are the same sequence stated twice, and
this table is its single implementation.

| # | Act | Source § | 3D budget |
|---|---|---|---|
| 01 | Identity (empty screen) | §3 | — |
| 02 | Initialization | §4 | persistent |
| 03 | Data formation | §5 | persistent |
| 04 | Portrait | §6 | persistent |
| 05 | Shatter → work | §7 | persistent |
| 06 | Experience | §8–9 | CSS 3D only |
| 07 | Projects | §10–11 | persistent (handoff) |
| 08 | Chaos → architecture → under the hood | §29, §12–14 | 2D / SVG |
| 09 | Database | §15 | lazy |
| 10 | AI / RAG | §16 | lazy |
| 11 | Git graph | §17 | lazy |
| 12 | Build log | §18 | — |
| 13 | Terminal → deploy → live | §19–23, §27 | lazy |
| 14 | The machine | §24, §26 | lazy |
| 15 | Tech field | §25 | lazy |
| 16 | Field notes → contact | §32–35 | — (2D by design, §32) |

Act 06's "3D career path" (source §9, marked *optional* in the source) is built
with CSS 3D transforms on the `$ experience --list` entries, not a WebGL scene.
Source §8's command-history interface is the primary treatment; the path is
depth applied to it, which keeps a text-heavy act readable and adds no scene to
the lazy-mount budget.

Acts 08 and the §14 animated API packets are **SVG, not Three.js**. They are
flat node-and-edge diagrams where 3D adds cost and subtracts legibility; source
§39 explicitly directs using 2D where 3D is unnecessary, and packets travelling
an SVG path are cheaper and crisper than sprites.

**Act 08 is one continuous movement, not three sections.** Source §29's scattered
tech labels are the act's *entry state*; as scroll progresses they settle into
§12's layered stack, which resolves into §13's full request graph, at which point
§14's labelled packets begin travelling the edges. Chaos becomes architecture,
then the architecture comes alive. The same SVG node set is reused throughout —
positions are interpolated, nodes are never swapped — so the act reads as one
idea rather than three diagrams in sequence.

### Code → Reality (source §28)

§28 is a transformation *spanning* acts, not an act of its own: the persistent
canvas's `project` buffer (act 07) is the "3D component" §28 describes, and act
13's deploy sequence is where it moves into the pipeline. Implementation: the
`$ npm run build` line in act 13's script triggers the same buffer the identity
canvas already owns, so code fragments resolving into the project face is the
existing particle machinery under a new label — not a second system.

### Persistent identity canvas (acts 02–07)

One `InstancedMesh` with a fixed particle budget that never grows. Each phase is
a different **target-position buffer**; particles are lerped between buffers and
are never destroyed and recreated:

```
init      → scattered field                          (§4)
data      → keyword lattice                          (§5)
portrait  → point cloud sampled from photo alpha     (§6)
shatter   → outward velocity field                   (§7)
project   → screen-plane grid → 3D project face      (§11)
```

This continuity is the entire justification for the hybrid architecture. §7's
portrait-breaks-into-project-particles is source §43's Priority 2, and it only
reads as genuine transformation if the same particles persist across the beat.

**Portrait fallback:** with no photo supplied, act 04 samples a procedural
geometric head-form rather than an image alpha. Source §6 states it *prefers* a
stylized/low-poly treatment over a generic avatar, so this is a legitimate final
answer, not a degraded placeholder.

### Lazy set pieces

Acts 09, 10, 11, 13, 14, 15 are self-contained — they never exchange geometry
with each other. Each implements one shared lifecycle contract:

- mount when within one viewport of entry (`next/dynamic`, `ssr: false`)
- `dispose()` every geometry, material, and texture on exit
- `frameloop="demand"` when static, so idle scenes cost zero GPU

A shared `useSceneLifecycle` hook enforces this, so no scene can leak by
forgetting to clean up.

## 5. Monochrome Design System

With color removed, three channels carry all meaning: **luminance, motion, and
inversion.**

### Ramp

Nine steps from `#0A0A0B` (canvas) to `#F2F0ED` (warm off-white — pure `#FFF`
reads clinical and blows out against 3D). Every element takes a ramp step, never
an arbitrary hex. Depth in the 3D scenes is luminance plus fog, so the same ramp
governs both DOM and WebGL.

### Type

- **Mono** (JetBrains Mono) — terminal, logs, chapter numbers, labels, system text
- **Grotesk** (Inter Tight, tight tracking) — §36 editorial headlines, large numbers
- **Serif** — confined to §32 Field Notes

The serif is deliberate: §32 is a 2D palate-cleanser after the 3D acts, and a
different type family makes that contrast structural rather than merely
"fewer animations here".

### State without color

- **Live / active** — 100% luminance plus a dot on a slow opacity breath
  (~2.4s). Idle elements sit at 40%. *Alive is bright and moving; dormant is dim
  and still.*
- **Success (§22)** — contrast by subtraction. At `DEPLOYMENT COMPLETE`
  everything drops to 20% while `● SYSTEM ONLINE` holds 100%, and the page
  ground lifts one ramp step for ~400ms, like a rack powering up. Nothing turns
  green; the room gets brighter.
- **Failure (§21)** — **inversion.** The terminal block flips to black-on-white
  with a two-frame horizontal jitter. In a monochrome system inversion is the
  loudest available signal, and reserving it exclusively for failure keeps it
  undiluted.

### Texture

Fine film grain across the page and 1px hairline rules. Monochrome flattens
easily; grain restores the sense of a physical instrument.

### Cursor and parallax (source §30)

A single global cursor component, subtle by default: a small ring that scales on
hover. Over interactive targets it swaps to a contextual label —

| Target | Label |
|---|---|
| Project | `VIEW ↗` |
| Live deployment | `OPEN ↗` |
| GitHub / source | `CODE ↗` |

Parallax is capped at **±6px of camera offset** on 3D objects, damped. Source §30
is explicit that the page must not move aggressively with the mouse; the cap is
written here so it is a constraint rather than a matter of taste during
implementation. Touch devices and reduced-motion get the native cursor and no
parallax.

## 6. Terminal Engine and Content

### One engine, three mounts

The terminal is a single component driven by a declarative script:

```ts
type Step =
  | { t: 'cmd';      text: string }
  | { t: 'out';      lines: string[]; speed?: number }
  | { t: 'progress'; label: string; ms: number }
  | { t: 'ok' | 'fail'; text: string }
  | { t: 'wait';     ms: number }
  | { t: 'prompt';   field: string }
```

Three consumers share the runtime:

| Mount | Source § | Stepped by |
|---|---|---|
| Deploy terminal | §19–22 | scroll progress |
| Contact terminal | §33 | user input |
| Easter egg (Ctrl + `` ` ``) | §34 | typed commands |

Each is a different script against one runtime, so typing cadence, caret, and
wrap behaviour are identical everywhere and bugs have one home.

### Failure is canon

The deploy **fails on first run** (module-not-found), shows `[RETRY]` and
`[VIEW LOGS]`, and succeeds only on retry.

*Rationale:* source §21 demands a failure state, but simulated logs would leave
it dead code. Making failure canon satisfies §21 genuinely, is truer to
engineering than a flawless build, makes §22's payoff earned rather than
inevitable, and hands the visitor agency at precisely the moment source §43
ranks Priority 1.

*Risk and mitigation:* a visitor who scrolls on without clicking would stall the
narrative. Auto-retry fires after 4s — clicking accelerates the sequence, but
inaction never traps anyone.

### Content

One `content.ts` exports typed objects: `identity`, `experience[]`,
`projects[]`, `stack[]`, `fieldNotes[]`, `links`, `buildLog[]`, and terminal
`scripts`. Every placeholder is marked `// TODO:ASSET`.

No component hardcodes a string, URL, or log line. Swapping in the real
portrait, six clips, and live project URLs is an edit to this one file.

**Projects (source §10), as case studies, not a grid:**

1. **Multilanguage System** — multilingual localization platform with dynamic
   language switching, administration, authentication, APIs, cloud assets.
   React, Node.js, Express, MongoDB, JWT, REST, Cloudinary, Docker.
2. **AI Resume Analyzer** — resume analysis and improvement.
   Resume → Analysis → Skills → ATS/Role Matching → Recommendations.

## 7. Animation Principles (source §37)

The source budgets animation at **70% clarity / 30% experimentation** and names
what qualifies as each. This is a review gate, not a sentiment: every animation
added must name the thing it communicates, or it does not ship.

**Sanctioned — these carry meaning:**

| Animation | Communicates |
|---|---|
| portrait → particles → project | person becomes work |
| project UI → architecture | surface has depth |
| git graph → deployment | development reaches production |
| terminal → live website | engineering produces a real product |
| chaos → architecture | the engineering act itself |
| packets along edges | APIs |

**Prohibited outright:**

- decorative floating objects with no referent
- continuously spinning 3D objects
- any motion that runs while text is meant to be read

The third is the operative constraint: where an act has both a visual and
copy, motion resolves *before* the copy is legible, never underneath it.

## 8. Performance

Source §39 is flagged "extremely important", so it gets hard numbers.

| Budget | Target |
|---|---|
| Initial JS | ≤ 250KB gzipped (Three.js core ~150KB of it) |
| Frame rate | 60fps desktop, 30fps mobile, sustained |
| Particles | 24k desktop → 6k mobile, one `InstancedMesh` |
| Scenes at load | identity canvas only |

**Video (§18):** six tiles, `preload="none"` with poster, `<source>` WebM before
MP4, IntersectionObserver play/pause, hard-paused off-viewport. Nothing
downloads until its act is near.

## 9. Responsive and Accessibility

**Tiers, not scaling (§40).** `mobile` is a declared tier, not a shrunken
desktop:

- identity canvas keeps running — it is the identity moment
- heavy set pieces (machine, server rack, tech field) fall back to SVG/CSS
- scroll distances shorten ~40% so the narrative does not become a slog
- the terminal stays full fidelity on every tier, since §43 ranks it first

**Reduced motion.** `prefers-reduced-motion` must not kill animation and leave
empty sections. Each act declares a **static end-state**, so the site renders as
a complete editorial document with every beat's final composition intact.
Terminal scripts print instantly rather than typing.

## 10. Verification

**Vitest** — pure logic worth testing: scroll→progress math, terminal script
runtime, act-range registration.

**Playwright** — the things that break silently:

- each act reaches its declared end-state
- chapter indicator tracks the correct act
- no WebGL context leaks across a full scroll (context count must not climb)
- reduced-motion mode renders every section

Signature moments are additionally verified by running the real page and
screenshotting, not by assertion alone.

## 11. Known Risks

1. **Pacing, not scenes.** Sixteen acts of scroll choreography is a large
   surface, and the thing most likely to disappoint is not any single scene but
   the rhythm between them. Scroll distances need tuning against the running
   site; a calibration pass after the acts exist is expected work, not rework.
2. **Placeholder gap.** Until the portrait, six clips, and live URLs arrive, §18
   and §22 demonstrate their mechanics rather than the real content. The
   `content.ts` boundary keeps that swap cheap.
3. **Monochrome legibility.** Removing color removes the easiest contrast tool.
   The luminance ramp must be enforced consistently or the 3D acts will muddy.

## 12. Out of Scope

- Real CI/CD log streaming, WebSocket/SSE backend (source §20)
- Real health endpoint polling (source §23) — panel renders from static data
- CMS or authoring UI for Field Notes
- Analytics, i18n of the portfolio itself
