# UI/UX Audit — Sandeep Sinha Portfolio

**Date:** 2026-09-17
**Method:** ui-ux-pro-max checklist (priority 1→10), a read of the source, and screenshots taken this session at 390×844 (phone) and 1440×900 / 1024×900 (desktop).
**Not done:** Lighthouse / Core Web Vitals run, real-device testing (iOS Safari, Android Chrome), screen-reader pass. Treat performance numbers below as estimates from file sizes, not measurements.

**Skill recommendation for this product:** *Scroll-Triggered Storytelling* on a *Dark Mode (OLED)* style. The site already follows this pattern (16 acts, 9 chapters, chapter indicator, closing CTA), so the audit is about execution, not direction.

---

## Summary

| Priority | Category | Status | Open issues |
|---|---|---|---|
| 1 | Accessibility | Good base, gaps | 4 |
| 2 | Touch & Interaction | Needs work | 4 |
| 3 | Performance | Needs work | 4 |
| 4 | Style | Strong | 2 |
| 5 | Layout & Responsive | Needs work | 6 |
| 6 | Typography & Colour | Mostly good | 3 |
| 7 | Animation | Good | 3 |
| 8 | Forms & Feedback | n/a (no forms) | 1 |
| 9 | Navigation | Good | 3 |
| — | Content & polish | Needs work | 5 |

**Top 5 to fix first**

1. **Pinned acts clip on short phones** (L1). Everything was tuned to fit 390×844; a 375×667 phone or any phone in landscape will cut content off.
2. **Header actions hidden on phones** (N1). Résumé, GitHub and Contact are invisible below 640px until the very last act.
3. **Loader blocks for 3.6s on every visit** (P1). No skip, no "seen it already" memory.
4. **Project links are tiny with no enlarged tap area** (T1). 10px text, ~13px tall targets, on the section recruiters click most.
5. **Default Next.js favicon and no social preview** (C1). The link looks unbranded when shared on LinkedIn/WhatsApp.

---

## What is already good

Keep these; they are correct and some are better than typical portfolios.

- **Reduced motion is handled properly.** Lenis falls back to native scroll (`src/scroll/LenisProvider.tsx:23`), the particle field drops to the mobile budget, the heading mask parks at rest, and the global rule collapses animation durations (`globals.css:170`).
- **Focus ring is visible everywhere.** A blanket `:focus-visible` outline in the chapter colour (`globals.css:374`).
- **Contrast is designed, not guessed.** The neutral ramp documents contrast per step (ramp-4 = 4.6:1, ramp-6 = 9.2:1 on canvas), a test enforces tokens ↔ CSS parity, and ramp-3 is kept out of text.
- **Small text links get a 44px hit area** via `.link-inline::after` (`globals.css:387`) — where the class is applied.
- **Diagrams are labelled.** SVGs carry `role="img"` and descriptive `aria-label`s (acts 08, 11).
- **Semantic structure.** One `h1` (act 01), `h2` per act via `Display`, `h3` for roles and projects, `<main>`, `<nav aria-label>`, `aria-current` on the active chapter, `aria-expanded`/`aria-controls` on the menu, Escape closes it.
- **No horizontal scroll at 390px** — covered by `e2e/journey.spec.ts`.
- **Pinned-frame fit is tested** at 390×844 and 1440×900 (`e2e/fit.spec.ts`).
- **Type system has tokens** (`SIZE`, `DISPLAY`, `TRACK`, `MEASURE` in `src/design/tokens.ts`) with an 11px floor.
- **Mobile layouts exist for the diagrams** (act 08 portrait layout, act 11 narrow graph) rather than shrinking desktop SVGs.

---

## 1. Accessibility (CRITICAL)

### A1 — No skip link · Medium
There are 16 acts and a loader before any content. A keyboard user tabs through the header and nav on every load with no way to jump to the work.
**Fix:** a visually-hidden-until-focused `<a href="#07-projects">Skip to projects</a>` as the first element in `src/app/page.tsx`.

### A2 — Loader is not announced and traps attention · Medium
`src/ui/loader/Loader.tsx` covers the page (`fixed inset-0 z-[10000]`) for at least 3.6s. There is no `aria-live`/`aria-busy` and nothing tells a screen-reader user the page is loading; the content behind is still in the tab order.
**Fix:** `aria-busy="true"` on `<main>` while loading and `inert` on it; `role="status"` on the loader's text.

### A3 — Truncated descriptions with no way to read the rest · Low
Compact project cards clamp the description to 3 lines (`line-clamp-3`, `src/acts/07-projects/index.tsx`). 3D Shirt Customizer and Task Buddy are currently cut. `truncation-strategy` asks for full text via expand/tooltip.
**Fix:** put the full text in the `title` attribute, or shorten those two descriptions in `content.ts` so nothing is clamped.

### A4 — Contrast is verified only on the opening screen · Low
`e2e/a11y.spec.ts` checks AA on act 01 only. Tint colours used as text (e.g. `var(--tint-b)` for project numbers, links, sub-headings) change per chapter and are not checked against the canvas. Act 15's depth-faded technology names drop well below 4.5:1 by design, and they are content, not decoration.
**Fix:** extend the a11y spec to sample each act; give act 15's faded words an `aria-hidden` duplicate list or a minimum opacity that clears 3:1.

---

## 2. Touch & Interaction (CRITICAL)

### T1 — Project card links: tiny targets · High
`Launch …`, `Source`, `Frontend`, `Backend` are `text-[10px]` mono with no `.link-inline` class (`src/acts/07-projects/index.tsx:77-90`). Touch target ≈ 13px tall; the skill minimum is 44×44.
**Fix:** add `link-inline` to these links (the helper already exists), or pad them to `py-3`.

### T2 — Header actions and nav use 10–12px text · Medium
Desktop nav links are `text-[10px]` (`src/ui/SiteNav.tsx:49`); header actions are `text-[12px]` (`src/ui/SiteHeader.tsx`). Fine for a mouse, but at tablet widths (640–1279px) these are touch targets without the hit-area helper. The `Menu` button is 10px text with no padding.
**Fix:** `link-inline` on header links; `min-h-11 px-3` on the Menu button.

### T3 — Hover-only affordances on project cards · Low
Links only change on hover (`hover:underline`, `hover:text-ramp-8`). On touch there is no pressed state and nothing marks them as links except the `↗`.
**Fix:** add `active:` styles, and give `Launch` a persistent underline or border so it reads as the primary action.

### T4 — "Launch 3D", "Launch AI", "Launch User" · Low
The label is built from the first word of the project name (`project.name.split(' ')[0]`). For several projects it now reads oddly.
**Fix:** use `Live demo ↗` for all, or add an explicit `launchLabel` to `Project`.

---

## 3. Performance (HIGH)

### P1 — Loader minimum of 3.6s on every visit · High
`MIN_DURATION_MS = 3600` (`src/ui/loader/progress.ts:17`) applies even when assets are cached and on repeat visits. Recruiters often open a portfolio several times; each time they wait almost 4 seconds before seeing a name. No skip control.
**Fix:** remember a completed load in `sessionStorage` (wrap in try/catch) and shorten to ~800ms on repeat; allow click/Escape/scroll to skip.

### P2 — Project screenshots are unoptimised PNGs · Medium
`public/projects/` is 2.0MB across 10 PNGs; the largest is 566KB (1887×824) displayed at ~600px wide. `output: 'export'` means `next/image` optimisation is not available by default.
**Fix:** convert to WebP/AVIF at 1200px wide (expect ~80–150KB each), add `width`/`height` attributes, and keep `loading="lazy"`.

### P3 — WebGL particle field runs on phones · Medium
`IdentityCanvas` renders on mobile with a reduced count and `dpr={[1, 1.75]}`. Combined with Lenis and 16 scroll-driven acts, low-end Android devices are likely to drop frames. Not measured this session.
**Fix:** measure on a mid-range Android; if janky, cap `dpr` at 1 on mobile or replace the canvas with a static poster below 768px.

### P4 — Unused scaffold assets · Low
`public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` are Next.js template files referenced nowhere in `src`.
**Fix:** delete them.

---

## 4. Style Selection (HIGH)

The skill recommends Dark Mode (OLED) with minimal glow and visible focus for a developer portfolio; the site matches this and goes further with chapter tints, serif/grotesk pairing and terminal motifs. Consistency is strong.

### S1 — Flash entrance is heavier than the rest of the site · Low
The new project-card entrance (`brightness(2.4)`, glow, sheen) is the brightest effect on the page. It works, but it is out of step with the otherwise restrained motion, and it repeats for 11 cards.
**Fix:** consider `brightness(1.6)` and dropping the sheen on compact cards, keeping the full effect for the lead card of each group.

### S2 — Build log shows placeholder tiles · Medium
Act 12 ("THE WORK ITSELF — Short captures from the machine this was built on") renders six striped placeholders; every `webm`/`mp4` is `null` (`src/content/content.ts:343`). The act promises footage and shows none.
**Fix:** record 3–8s clips, or hide the act until clips exist.

---

## 5. Layout & Responsive (HIGH)

### L1 — Pinned acts only fit a 390×844 frame · High
Acts pin a `h-screen overflow-hidden` frame. The fit test uses 390×844, and act 06 fits with ~4px to spare. On a 375×667 phone (iPhone SE/8), any phone in landscape, or with a larger system font size, acts 06, 09, 10, 12 and 13 will clip with no scrollbar and no symptom.
**Fix (proper):** below `lg`, stop pinning — `lg:sticky lg:h-screen lg:overflow-hidden` — and let `ActSplit` flow. This needs the reveal timings in `ActSplit`/acts to tolerate non-pinned progress. **Fix (quick):** add a 375×667 viewport to `e2e/fit.spec.ts` to see the real extent first.

### L2 — `h-screen` (100vh) instead of dynamic viewport units · Medium
16 uses of `h-screen`/`min-h-screen`. On mobile browsers 100vh includes the area behind the URL bar, so pinned frames are taller than the visible screen and bottom content (chapter indicator, last rows) sits under browser chrome. The menu already uses `100dvh` correctly.
**Fix:** `h-dvh` / `min-h-dvh` (Tailwind 4 supports both) for pinned frames.

### L3 — Chapter indicator overlaps content on phones · Medium
`ChapterIndicator` is `fixed bottom-6 right-6` (`src/ui/ChapterIndicator.tsx:16`). In screenshots it overlaps act 13's status rows and act 09's next eyebrow.
**Fix:** hide below `sm`, or reserve `pb-16` in pinned frames on mobile.

### L4 — Act 15 technology names collide on phones · Medium
At 390px the scattered field overlaps words (e.g. "RAG", "MongoDB", "React" on top of each other), making several unreadable.
**Fix:** below `sm`, render the stack as a wrapped tag list instead of the scattered field.

### L5 — Act 14 layers slide in past the left edge · Low
The layer rows animate horizontally and are cut at the screen edge mid-animation on phones ("3 · DATA" clipped).
**Fix:** use vertical travel or opacity below `sm`.

### L6 — No scroll cue on phones · Low
The "scroll to initialize" prompt is hidden below `lg` (it overlapped the capability grid). Phone visitors on a full-height hero get no hint to scroll.
**Fix:** render it in flow (not absolute) below the grid on mobile.

---

## 6. Typography & Colour (MEDIUM)

### Y1 — Raw pixel sizes outside the type tokens · Medium
Despite the `SIZE` tokens, source still has 22× `text-[10px]`, 11× `text-[11px]`, 5× `text-[12px]`, 1× `text-[11.5px]`, and ~35 raw `tracking-[…]` values. `text-[10px]` is below the documented 11px floor.
**Fix:** replace with `text-label` / `tracking-label` / `tracking-eyebrow`; add a lint or test that fails on `text-[10px]`.

### Y2 — Body copy on phones is 15px · Low
`--text-body` is 0.9375rem. The skill asks for 16px minimum body on mobile. The site's grotesk is readable at 15px, so this is minor.
**Fix:** `text-base sm:text-body` for long paragraphs (experience bullets, project descriptions).

### Y3 — Heavy letter-spacing on long uppercase runs · Low
Tech stacks and labels use 0.22–0.34em tracking in uppercase mono (e.g. `ZUSTAND · TAILWIND CSS 4 · PDF.JS · SPLINE`). Long runs become slow to read.
**Fix:** cap tracking at `0.16em` for runs longer than ~3 words.

---

## 7. Animation (MEDIUM)

### M1 — Entrance durations above 500ms · Low
Loader clip transition 900ms, card flash 750ms + 900ms sheen, heading transition 1100ms. The skill's guide is ≤400ms for transitions. These are deliberate "cinematic" entrances, not UI feedback, so this is a judgement call.
**Fix:** keep the hero/loader; trim the card flash to ~500ms.

### M2 — Animations above the fold of a jump stay hidden · Low
Project cards stay `opacity: 0` until they intersect. Using the nav to jump past them and then scrolling up works, but a fast fling can show empty space for a moment.
**Fix:** acceptable as-is; if it bothers you, use `rootMargin: '0px 0px 20% 0px'` so cards start a little before entering.

### M3 — Self-playing diagrams replay on every pass · Low
Acts 08 and 11 rebuild each time the reader scrolls back through them. Charming once, tedious on the third pass.
**Fix:** play once per session.

---

## 8. Forms & Feedback (MEDIUM)

### F1 — Contact is `mailto:` only · Medium
Both "Start a conversation" and header "Contact" are `mailto:` links. On machines with no mail client (common on Windows and work laptops) the click does nothing visible.
**Fix:** add a "Copy email" button with a brief "Copied" confirmation next to the CTA, and show the address as text.

---

## 9. Navigation (HIGH)

### N1 — Header actions hidden below 640px · High
Résumé, View the work (GitHub) and Contact are `hidden sm:flex` (`src/ui/SiteHeader.tsx`). On phones they only exist in act 16 — the last screen of a very long scroll.
**Fix:** add them to the mobile menu panel in `SiteNav.tsx` beneath the chapter list.

### N2 — Nav jumps without a URL hash · Low
Nav clicks `preventDefault` and scroll via Lenis, so the address bar never updates. Sections cannot be shared (e.g. link straight to projects), and Back does not return to the previous position.
**Fix:** `history.replaceState(null, '', '#' + target)` after scrolling; handle an incoming hash on load after the loader.

### N3 — Menu does not trap focus or lock scroll · Low
The mobile menu panel opens with Escape support, but focus is not moved into it and page scroll continues behind it.
**Fix:** focus the first link on open, return focus to the Menu button on close, and pause Lenis while open.

---

## Content & polish

### C1 — Default favicon, no social preview · High
`src/app/favicon.ico` is the stock Next.js icon (25,931 bytes). Metadata has only `title` and `description` — no `openGraph`, `twitter`, `themeColor`, or preview image. A shared link shows a blank card.
**Fix:** add an `SS` monogram favicon, `app/opengraph-image.png` (1200×630), and `openGraph`/`twitter` fields in `layout.tsx`.

### C2 — Meta description is abstract · Medium
"From nothing to code to system to build to deploy to live." does not say who, what role or what stack. This is the search-result snippet.
**Fix:** e.g. "Sandeep Sinha — full-stack & AI engineer (React, Node.js, RAG). Internships at Modicare and VoyageX.ai, 11 shipped projects."

### C3 — Lead project has no screenshot or live link · Medium
Multilanguage System is the featured card and the only one with the placeholder grid instead of an image, and it has no live URL. The strongest slot shows the weakest visual.
**Fix:** add a screenshot, or promote a project that has one (e.g. AI Resume Analyzer) to first place.

### C4 — Hand-written pipeline steps need checking · Low
The step lists for the 9 imported projects were written from their descriptions, not from the projects themselves.
**Fix:** review in `src/content/content.ts`.

### C5 — Committed `.env` files in the old public repo · High (security, not UI)
`sinhasandeep2006/Portfolio` contains `Backend/.env` and `Backend_using_mongodb/.env`. If they hold real credentials they are exposed and remain in git history.
**Fix:** rotate those credentials.

---

## Suggested order

| Step | Items | Effort |
|---|---|---|
| 1 — Quick wins | C1, C2, P4, T1, T4, N1, A1 | ~2 hours |
| 2 — Mobile robustness | L2, L3, add 375×667 to fit test, L4, L6 | ~half day |
| 3 — Load experience | P1, P2, A2, F1 | ~half day |
| 4 — Structural | L1 (stop pinning below `lg`) | 1–2 days |
| 5 — Content | C3, S2, C4, A3 | depends on assets |
| 6 — Polish | Y1–Y3, M1–M3, N2, N3, S1, T2, T3, A4, P3 | ongoing |
