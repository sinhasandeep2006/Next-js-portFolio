import { test, expect } from '@playwright/test'
import { pastLoader } from './helpers'

test.setTimeout(180_000)

/**
 * Does a pinned act's content still fit the frame that clips it?
 *
 * Every act past the opening pins a full-viewport frame with overflow-hidden
 * and no scroll of its own. Content taller than that frame is not scrolled to
 * — it is silently cut off, with no scrollbar, no ellipsis and no symptom.
 * Nothing else in this suite can see it happen.
 *
 * This exists because it did happen: adding two more roles to `experience`
 * took act 06 to 1792px inside an 844px window, hiding two thirds of the CV on
 * a phone while the desktop layout looked perfect.
 */

const PINNED = [
  '02-initialization',
  '06-experience',
  '08-under-the-hood',
  '09-database',
  '10-rag',
  '11-git',
  '12-build-log',
  '13-deploy',
  '14-machine',
  '15-tech-field',
  '16-notes-contact',
]

/**
 * Acts known to overflow at phone width, with the measurement at the time of
 * writing. These are not content bugs — they are the one structural issue
 * documented as P1-2 in docs/ui-ux-audit.md: below `lg` the two columns stack
 * inside a frame that is still pinned to one viewport. Fixing it means not
 * pinning below `lg`, which also needs the per-act scroll lengths in
 * registry.ts to adapt, so it is its own piece of work rather than a patch.
 *
 * Listed here rather than skipped, so the suite still fails if a new act joins
 * them or a listed one gets worse.
 */
const KNOWN_OVERFLOW: Record<string, number> = {
  '06-experience': 900,
  '09-database': 990,
  '12-build-log': 1650,
}

async function tallestIn(page: import('@playwright/test').Page, id: string) {
  return page.evaluate((i) => {
    const frame = document.getElementById(i)!.querySelector('.sticky') as HTMLElement | null
    if (!frame) return null
    let worst = 0
    for (const el of frame.querySelectorAll('ol,ul,div,h2,p')) {
      const h = (el as HTMLElement).getBoundingClientRect().height
      if (h > worst) worst = h
    }
    return { frame: Math.round(frame.getBoundingClientRect().height), content: Math.round(worst) }
  }, id)
}

for (const vp of [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
]) {
  test(`pinned acts fit their frame at ${vp.w}x${vp.h}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.w, height: vp.h })
    await page.goto('/')
    await pastLoader(page)
    await page.waitForTimeout(600)

    const failures: string[] = []

    for (const id of PINNED) {
      const range = await page.evaluate((i) => {
        const a = document.getElementById(i)!
        return { top: a.offsetTop, height: a.offsetHeight }
      }, id)

      // Three points across the act: an act can be fine on arrival and
      // overflow later, once its own beats have brought more content in.
      for (const at of [0.35, 0.6, 0.85]) {
        await page.evaluate((y) => window.scrollTo(0, y), range.top + range.height * at)
        await page.waitForTimeout(300)
        const r = await tallestIn(page, id)
        if (!r) continue

        // A 2px allowance for subpixel rounding on fractional viewport units.
        const budget = vp.w >= 1024 ? r.frame + 2 : (KNOWN_OVERFLOW[id] ?? r.frame + 2)
        if (r.content > budget) {
          failures.push(`${id} @${at}: content ${r.content}px in a ${r.frame}px frame (budget ${budget})`)
        }
      }
    }

    expect(failures, `content clipped by its own pinned frame:\n${failures.join('\n')}`).toEqual([])
  })
}
