# UI/UX Audit — Portfolio

Date: 2026-09-16
Method: `ui-ux-pro-max` skill (design-system generation + the 10 priority rule
categories), read against the whole of `src/`, `e2e/`, and the build config.
Scope: everything that changes how the site **looks, feels, moves, or is
interacted with**. No code was changed; this is the change list.

---

## 0. Verdict

The design system itself is the strongest part of this project. `src/design/tokens.ts`
is a genuine single source of truth with a contrast-tested ramp, a chapter tint
arc, and a unit test that fails on drift. Focus rings, reduced-motion, film grain,
scrims over the particle field, and the `.link-inline` hit-area helper are all
already in place — that is more discipline than most portfolios ship with.

The problems are concentrated in four places:

1. **Keyboard and screen-reader flow** — navigation jumps do not move focus, and
   the mobile menu is a `<div>` pretending to be a dialog.
2. **Mobile** — 15 acts pin a `100vh` frame with `overflow-hidden` around content
   that stacks vertically below `lg`. It fits today because the content is thin.
   It stops fitting the moment a second experience role is added. And nothing in
   the test suite runs at a phone width.
3. **Content** — every `liveUrl`, `sourceUrl`, `image` and `video` is `null`,
   and there is one experience role. The interaction design is writing cheques
   the content cannot cash.
4. **Discoverability outside the page** — no OG image, no social metadata, no
   sitemap. A portfolio that cannot be shared as a link is doing half a job.

Counts: **8 P0**, **7 P1**, **9 P2**, **7 P3**.

---

## 1. Design system — decision record

`ui-ux-pro-max --design-system "developer portfolio personal site immersive scroll dark editorial"` returned:

| Dimension | Generator output | Decision |
|---|---|---|
| Pattern | Scroll-Triggered Storytelling — chapter colours, progress indicator, climax CTA | **Adopt (already built).** `ChapterTint` + `ChapterIndicator` + act 16 CTA are exactly this pattern. |
| Style | Motion-Driven — scroll effects, entrance animation, microinteractions | **Adopt (already built).** |
| Colour | Monochrome `#18181B` + blue `#2563EB` accent | **Reject.** The existing `RAMP` + `ACCENT` spectrum is more distinctive and is contrast-tested. A generic blue accent would be a downgrade. |
| Typography | Inter / Inter | **Reject.** DM Serif Display over League Spartan with JetBrains Mono for labels is the editorial voice of the piece. Inter would flatten it. |
| Anti-patterns | Corporate templates, generic layouts | Clear — nothing here is template-shaped. |

The generator's warnings on the Motion-Driven style are the ones that apply:
**Performance ⚠** and **Accessibility ⚠ prefers-reduced-motion**. Both show up
below.

**Rule to carry forward:** the palette question is closed. Do not re-run the
generator and swap the palette; the design system lives in `src/design/tokens.ts`
and its test.

---

## 2. P0 — Accessibility (must fix before launch)

Rule category §1 Accessibility, §2 Touch & Interaction — both CRITICAL.

### P0-1 · Navigation does not move focus
`src/ui/SiteNav.tsx:35-39`

`go()` calls `scrollToId()` and returns. The page scrolls; focus stays on the
link that was clicked. A keyboard user presses a chapter link, then Tab, and
lands back in the header — they have no way to reach the content they just
navigated to. WCAG 2.4.3, and the skill's `focus-on-route-change` rule.

**Change:** after the scroll settles, move focus to the target section.

```ts
// scrollToId already resolves the element; give it the focus too.
const el = document.getElementById(target)
if (el) {
  el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}
```

Do it inside `scrollToId` in `src/scroll/LenisProvider.tsx:14-19` so every
caller gets it, not just the nav. Lenis's `scrollTo` accepts an `onComplete`
callback — focus there, not immediately, or the focus jump fights the smooth
scroll.

### P0-2 · Mobile menu is not a dialog
`src/ui/SiteNav.tsx:70-105`

The panel covers the viewport and traps nothing. Missing: `role="dialog"`,
`aria-modal="true"`, focus moved into the panel on open, focus returned to the
Menu button on close, and a scroll lock on the body. Escape is handled
(`:22-27`) — that is the only part that is right.

**Change:**
- `role="dialog" aria-modal="true" aria-label="Sections"` on the panel.
- On open: focus the first link. On close: `buttonRef.current?.focus()`.
- Trap Tab inside the panel while open, or use `inert` on the rest of the page.
- Set `document.body.dataset.loading`-style scroll lock, or stop Lenis while
  open (`lenis.stop()` / `lenis.start()`) — the wheel currently scrolls the page
  underneath the open menu.

### P0-3 · Menu button is a ~13px touch target
`src/ui/SiteNav.tsx:60-68`

10px mono text with no padding. The site's own `.link-inline` helper exists for
exactly this (`src/app/globals.css:212-227`) and is not used here. Minimum is
44×44pt.

**Change:** `className="... px-3 py-3 -mx-3 -my-3"` (padding grows the target,
negative margin keeps the layout identical), or add `link-inline`.

### P0-4 · Desktop chapter links are the same 13px target
`src/ui/SiteNav.tsx:44-54`

Eight 10px mono links in a `gap-5` row. `.link-inline`'s `-16px -8px` inset would
make neighbouring targets overlap at that gap, so use vertical padding instead:
`py-3 -my-3`. Horizontal gap is already 20px, which clears the 8px minimum
spacing rule.

### P0-5 · `ramp-3` used as text colour
`src/acts/13-deploy/index.tsx:89` (`PENDING` status),
`src/acts/07-projects/ProjectTerminal.tsx:127,135` (disabled button labels)

`src/design/tokens.ts:20-24` states the rule explicitly: *"Anything below step 4
is a surface or a rule, never type."* `#515169` on `#07070E` is ~2.4:1. The
project is violating its own documented constraint.

**Change:**
- `13-deploy` PENDING → `var(--color-ramp-4)` (4.6:1, AA at any size).
- Disabled buttons → keep a legible colour and express disabled the way Material
  does: `disabled:opacity-40 disabled:cursor-not-allowed`, not a colour swap into
  an unreadable step.

### P0-6 · Animated opacity drops body text below AA
`src/acts/15-tech-field/index.tsx:47` — `opacity: t * (0.5 + item.depth * 0.4)`

At `depth: 0` a `ramp-6` word settles at 0.5 opacity → ~4.4:1 effective, and the
words behind it are the *stack list*, i.e. real content. Seventeen other places
in `src/acts/*/index.tsx` animate opacity on text the same way; they mostly end
at 1, this one does not.

`e2e/a11y.spec.ts:46` skips any element under 0.95 opacity, so this class of
defect is invisible to the current suite.

**Change:** raise the floor to 0.7 and use `ramp-7` for the recessed words, so
the depth effect survives but the floor stays above 4.5:1. Then extend the a11y
spec to check *settled* opacity (see §6).

### P0-7 · No skip link
`src/app/layout.tsx:25-31`

Nine nav links plus a header before `<main>`, on a sixteen-act page. Keyboard
and switch users tab the whole header on every visit.

**Change:** first child of `<body>`, a visually-hidden-until-focused anchor to
`#main`, and `id="main"` on the `<main>` in `src/app/page.tsx:18`.

### P0-8 · Streaming terminal logs are announced line by line
`src/acts/07-projects/ProjectTerminal.tsx:86` and `src/acts/13-deploy/index.tsx`

`aria-live="polite"` is on the whole scrolling log container. A screen reader
will read every line of a scripted deploy as it streams — dozens of
announcements of decorative content.

**Change:** drop `aria-live` from the log region, mark it `aria-hidden="true"`
(it is a visual performance), and put a single `role="status"` element beside it
that announces the meaningful state changes only: "Deploying", "Deploy failed",
"Deployed — live link available".

---

## 3. P1 — Mobile & responsive

Rule category §5 Layout & Responsive — HIGH.

### P1-1 · `h-screen` (100vh) in 15 acts
`src/acts/02…16/index.tsx` — every `sticky top-0 h-screen overflow-hidden`

On iOS/Android the URL bar makes `100vh` taller than the visible viewport, so the
bottom of every pinned act sits under browser chrome. `SiteNav.tsx:73` already
uses `100dvh` — the rest of the codebase did not follow.

**Change:** `h-screen` → `h-dvh` across all 15 acts, and
`src/acts/01-identity/index.tsx:39` `min-h-screen` → `min-h-dvh`.

### P1-2 · Pinned frames clip stacked content on phones — the structural one
`src/ui/ActSplit.tsx:52-77` inside `sticky top-0 h-screen overflow-hidden`

Below `lg` the two columns stack. The parent is a fixed-height frame with
`overflow-hidden` and there is no scroll inside it, so anything taller than the
viewport is **silently cut off with no way to reach it**.

Today it fits because `experience` has one role and the lists are short. Add a
second role to `src/content/content.ts:24-40` and act 06 loses content at 375px
with no visible symptom.

**Change:** below `lg`, stop pinning. Let the act flow:

```tsx
<div className="lg:sticky lg:top-0 lg:h-dvh lg:overflow-hidden">
```

and give `ActSplit` a non-absolute mobile layout (`relative lg:absolute
lg:inset-0`, vertical padding instead of `items-center`). The scroll-progress
choreography stays exactly as it is on desktop; mobile gets a readable document,
which is what the `content-priority` rule asks for anyway.

### P1-3 · No contact route on mobile
`src/ui/SiteHeader.tsx:29`

"View the work" and "Contact" are `hidden … sm:flex`. On a phone the header
offers only a Menu of chapters. The `primary-action` rule wants one visible
primary CTA per screen; mobile has none until the reader reaches act 16 at the
end of a very long scroll.

**Change:** keep Contact visible at all widths (drop the `hidden`), or put
Contact as a pinned final row inside the mobile menu panel.

### P1-4 · Fixed indicator ignores safe areas
`src/ui/ChapterIndicator.tsx:14`

`fixed bottom-6 right-6` sits in the iOS home-indicator zone and overlaps the
centred content of acts 02–05 and 16 at phone widths.

**Change:** `bottom-[calc(1.5rem+env(safe-area-inset-bottom))]`,
`right-[calc(1.5rem+env(safe-area-inset-right))]`, and hide or shorten it below
`sm` (chapter number only, drop the label).

### P1-5 · Anchor targets land under the fixed header
`src/acts/ActShell.tsx:47-56`, `src/ui/SiteNav.tsx`

The header is ~68px tall and fixed. `scrollToId` lands the section's top edge at
viewport top, so the first ~68px of every act is behind the header.

**Change:** `scroll-margin-top: 5rem` on `section[data-act]` in `globals.css`.
One rule, covers every act and the `#contact` anchor.

### P1-6 · Body copy shrinks below the readable floor
`src/acts/06-experience/index.tsx:66,72` — `text-[15px] sm:text-[13.5px]`

`sm:` is min-width 640px, so this makes text *smaller on bigger screens*, landing
at 13.5px for all desktop reading. The `readable-font-size` rule wants 16px body;
15px is a defensible editorial choice, 13.5px is not.

**Change:** `text-[15px] lg:text-[15px]` — drop the shrink. If act 06 then
overflows its pinned frame, that is P1-2 talking, and P1-2 is the correct fix.

### P1-7 · Nothing is tested at a phone width
`playwright.config.ts:11`

One project, `Desktop Chrome`. `e2e/a11y.spec.ts` additionally forces 1440×900.
Every mobile finding in this document is undetectable by the current suite.

**Change:** add a second project:

```ts
{ name: 'mobile', use: { ...devices['iPhone 13'] } }
```

and add a spec asserting (a) `document.documentElement.scrollWidth <=
window.innerWidth` on every act — no horizontal scroll, and (b) no act's inner
content exceeds its pinned frame height.

---

## 4. P2 — Interaction, motion, performance

### P2-1 · `data-cursor="view"` is dead code
9 occurrences: `SiteHeader.tsx:32,39`, `01-identity:77`, `07-projects:80,85`,
`ProjectTerminal.tsx:102`, `16-notes-contact:79,120,134`

Nothing reads the attribute. There is no custom-cursor component in `src/`.

**Change:** delete all nine. (If a custom cursor was the intent: it is a
desktop-only flourish that must respect `prefers-reduced-motion` and must never
replace the real cursor over text inputs — but the lazy answer is delete, and add
it back only if the cursor is actually built.)

### P2-2 · Buttons have no pointer cursor
`src/acts/07-projects/ProjectTerminal.tsx:122-142`, `src/ui/SiteNav.tsx:60`

Browsers give `<button>` `cursor: default`, and Tailwind Preflight does not
change that. The skill's checklist calls this out explicitly.

**Change:** `cursor-pointer` on every `<button>`.

### P2-3 · No press state anywhere
Same files, plus the header CTA at `SiteHeader.tsx:29-45`.

Every interactive element has `hover:` and nothing else. On touch, hover is
either absent or sticky — the `press-feedback` / `hover-vs-tap` rules both apply.

**Change:** `active:bg-ramp-1 active:scale-[0.98]` (or an opacity step) with a
150–200ms transition, on buttons and the two header CTAs. `transition-transform
duration-150` keeps it inside the 150–300ms micro-interaction window.

### P2-4 · `touch-action` not set
No occurrence in `src/`.

**Change:** `touch-action: manipulation` on `button, a` in `globals.css` to drop
the legacy 300ms tap delay. One rule.

### P2-5 · Disabled state is colour-only
`src/acts/07-projects/ProjectTerminal.tsx:127,135`

Covered in P0-5 for the contrast half. The interaction half: there is no cursor
change and no reduced emphasis beyond hue, so a disabled Cancel still looks
pressable.

**Change:** `disabled:opacity-40 disabled:cursor-not-allowed`.

### P2-6 · The WebGL canvas runs for all sixteen acts
`src/three/identity/IdentityCanvas.tsx:22-36`

The comment at `:8-11` says it "spans acts 02-07". It is `fixed inset-0` and
mounted for the entire document, so a phone renders a particle system behind
nine acts that never show it. With `antialias: true` and `dpr: [1, 1.75]` that is
a continuous battery cost for nothing.

**Change:** pause the loop once act 07 is behind the reader —
`frameloop={visible ? 'always' : 'never'}`, driven off the existing scroll store.
Also drop `antialias` on the mobile branch; at `PARTICLE_COUNT.mobile` on points
it buys very little.

### P2-7 · Reduced motion still gets scroll-driven transforms
`globals.css:141-150` zeroes CSS durations, and the loader and Lenis both branch
on the preference correctly. But every act's `opacity`/`transform` comes from
inline styles computed by `reveal(progress, …)`, which the media query cannot
touch.

Scroll-linked motion is defensible under reduced-motion (the user is driving it).
The `translateY(…rem)` and `scale(…)` parts are not — they are motion the user
did not ask for, layered on the scroll.

**Change:** read the preference once into the scroll store and have `ActSplit`,
`ActIntro` and the acts collapse transforms to identity when set, keeping only
the opacity cross-fades.

### P2-8 · Project cards have no real content
`src/content/content.ts:44-70` — both projects have `liveUrl: null`,
`sourceUrl: null`, `image: null`, `video: null`.

The whole of act 07 is built around a deploy terminal whose payoff is "click to
view" — and the payoff path is `→ preview coming soon`
(`ProjectTerminal.tsx:112`). The interaction is excellent and it currently
resolves to nothing. This is the highest-leverage item in this document, and it
is content, not code.

**Change:** ship at least one live URL, one source URL, and one `16:9` screenshot
per project (WebP, ~1600×900). Until then the START button is a promise the site
breaks.

### P2-9 · One experience role, two projects
`src/content/content.ts:24-70`

Nine chapters of scroll architecture over one role and two case studies. The
`data-density` problem in reverse: the container is far larger than the content.

**Change:** either fill it (prior roles, 3–5 projects, real field notes) or cut
acts. The registry makes cutting cheap — `src/acts/registry.ts:36-70` is the only
place order and length live.

---

## 5. P3 — Metadata, sharing, shell

### P3-1 · No social metadata
`src/app/layout.tsx:15-18` — `title` and `description` only.

No `metadataBase`, no `openGraph`, no `twitter`, no OG image. Every share of this
link — the entire point of a portfolio — renders as a bare URL.

**Change:** add `openGraph` + `twitter` blocks and a 1200×630 OG image. Next's
`opengraph-image.tsx` convention works under `output: 'export'`.

### P3-2 · No `robots.txt` / `sitemap.xml`
Neither file nor route exists.

**Change:** `src/app/robots.ts` and `src/app/sitemap.ts` (both static-export
compatible).

### P3-3 · No structured data
**Change:** a JSON-LD `Person` block in `layout.tsx` — name, role, `sameAs` for
the three profile links already in `content.ts`.

### P3-4 · No theme colour / app icons
Only `src/app/favicon.ico`. No `apple-touch-icon`, no `manifest`, no
`themeColor`.

**Change:** add `themeColor: '#07070E'` to the Next `viewport` export and an
apple-touch-icon.

### P3-5 · README is still create-next-app boilerplate
`README.md`

It describes Geist, which this project does not use, and says nothing about the
act/chapter architecture that makes the codebase navigable.

**Change:** replace with: the act → chapter model, where the tokens live, the
`TODO:ASSET` convention, and how to run `test` / `e2e`.

### P3-6 · `<img>` without intrinsic dimensions
`src/acts/07-projects/index.tsx:44-50`

The `aspect-[16/9]` wrapper already reserves the space, so CLS is handled — but
add `width`/`height` attributes anyway for the no-CSS and slow-connection paths,
and ship WebP.

### P3-7 · Poster placeholder is unused
`public/posters/placeholder.svg` is referenced nowhere.

**Change:** delete, or wire it in as the `image: null` fallback instead of the
CSS grid pattern at `07-projects/index.tsx:51-53`.

---

## 6. Verification — tests to add

The existing suite is good and catches the things it was written for. These are
the gaps this audit walked through:

| Gap | Test to add | Where |
|---|---|---|
| Mobile entirely untested | `devices['iPhone 13']` project | `playwright.config.ts` |
| Horizontal scroll | assert `scrollWidth <= innerWidth` at 375px, scrolling through all 16 acts | new `e2e/mobile.spec.ts` |
| Pinned-frame clipping | assert each act's inner content height ≤ its frame height at 375px | new `e2e/mobile.spec.ts` |
| Faded text contrast (P0-6) | scroll each act to its settled state, then run the existing contrast walk without the `opacity < 0.95` skip | `e2e/a11y.spec.ts:46` |
| Focus after nav (P0-1) | click a chapter link, assert `document.activeElement` is inside the target section | `e2e/a11y.spec.ts` |
| Menu dialog semantics (P0-2) | open menu, assert focus is inside, Escape closes and returns focus to the button | `e2e/a11y.spec.ts` |
| Touch targets (P0-3/4) | extend the `.link-inline` 44px check to every `a` and `button` in the header | `e2e/a11y.spec.ts:78` |
| Token rule (P0-5) | assert no rendered text computes to `ramp-3` or below | `src/design/tokens.test.ts` can't see this — add to `e2e/a11y.spec.ts` |

---

## 7. Suggested order of work

1. **P0-5, P0-3, P0-4, P2-2, P2-4** — one-line fixes, ~30 minutes total, close
   four CRITICAL-category findings.
2. **P0-1, P0-2, P0-7, P0-8** — the keyboard/SR pass. One session.
3. **P1-1, P1-4, P1-5** — mechanical mobile fixes (`dvh`, safe areas,
   `scroll-margin`).
4. **P1-7 first, then P1-2** — add the mobile Playwright project *before*
   restructuring the pinned frames, so the restructure has something to prove
   itself against.
5. **P2-8, P2-9** — content. Blocks nothing technical and unblocks everything
   that matters.
6. **P3** — metadata and sharing, last but before any public link goes out.

---

## 8. Pre-delivery checklist

Carried from the skill, scoped to this project. None are ticked today.

**Accessibility**
- [ ] Focus moves to the target section after in-page navigation (P0-1)
- [ ] Mobile menu traps focus, returns it, locks background scroll (P0-2)
- [ ] Every interactive element ≥44×44pt including the 10px mono links (P0-3, P0-4)
- [ ] No rendered text at `ramp-3` or below (P0-5)
- [ ] No settled text below 4.5:1 after opacity is applied (P0-6)
- [ ] Skip link present (P0-7)
- [ ] Decorative terminal output not announced (P0-8)

**Layout**
- [ ] `dvh` everywhere a frame is pinned (P1-1)
- [ ] No content clipped inside a pinned frame at 375px (P1-2)
- [ ] No horizontal scroll at 375px in any act (P1-7)
- [ ] Fixed indicator respects safe areas (P1-4)
- [ ] Anchors clear the fixed header (P1-5)
- [ ] Body copy ≥15px at every breakpoint (P1-6)

**Interaction & motion**
- [ ] `cursor-pointer` on every button (P2-2)
- [ ] Press state on every button and CTA (P2-3)
- [ ] Disabled state = opacity + cursor, not an unreadable colour (P2-5)
- [ ] Reduced motion collapses transforms, keeps opacity (P2-7)
- [ ] WebGL loop pauses when off-screen (P2-6)
- [ ] No dead `data-cursor` attributes (P2-1)

**Content & sharing**
- [ ] At least one live URL, source URL and screenshot per project (P2-8)
- [ ] OG image and social metadata (P3-1)
- [ ] robots + sitemap (P3-2)
- [ ] README describes this project (P3-5)
