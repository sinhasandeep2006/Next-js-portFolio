import { test, expect } from '@playwright/test'
import { pastLoader } from './helpers'

test.setTimeout(120_000)

/** Scrolls to a point inside an act's own range, expressed as act progress. */
async function toAct(page: import('@playwright/test').Page, id: string, at: number) {
  await page.evaluate(
    ([actId, frac]) => {
      const el = document.querySelector(`[data-act="${actId}"]`) as HTMLElement | null
      if (!el) throw new Error(`act ${actId} not mounted`)
      const span = el.offsetHeight + window.innerHeight
      window.scrollTo({ top: el.offsetTop - window.innerHeight + span * frac, behavior: 'instant' })
    },
    [id, at] as [string, number],
  )
}

test('the architecture diagram draws itself without further scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await pastLoader(page)

  // Arrive once, then do not touch the scroll again.
  await toAct(page, '08-under-the-hood', 0.45)
  await page.waitForTimeout(250)
  await page.screenshot({ path: '.shots/diagram-early.png' })

  const drawn = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.diagram-edge')].filter((el) => {
        const off = parseFloat(getComputedStyle(el).strokeDashoffset)
        return off < 10
      }).length,
    )

  const early = await drawn()
  await page.waitForTimeout(2600)
  const late = await drawn()
  await page.screenshot({ path: '.shots/diagram-late.png' })

  // The scroll position is identical in both samples, so any progress is the
  // diagram's own clock rather than the reader's.
  expect(early, 'diagram was already complete on arrival').toBeLessThan(7)
  expect(late, 'diagram did not finish drawing on its own').toBe(7)
})

test('the deploy terminal runs itself without further scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await pastLoader(page)

  // Arrive once, then do not touch the scroll again.
  await toAct(page, '13-deploy', 0.4)
  await page.waitForTimeout(400)

  const lines = () => page.locator('[data-act="13-deploy"] p.whitespace-pre-wrap').count()
  const early = await lines()
  await page.screenshot({ path: '.shots/deploy-early.png' })

  // Waited for, not slept through: the script's length is a property of the
  // content and should be free to change without breaking this.
  await expect(
    page.locator('[data-act="13-deploy"]').getByText('APPLICATION ONLINE'),
    'the deploy never reached its end state on its own',
  ).toBeVisible({ timeout: 20_000 })

  const late = await lines()
  await page.screenshot({ path: '.shots/deploy-late.png' })

  expect(early, 'the session was already complete on arrival').toBeLessThan(late)
})

test('the commit graph writes itself without further scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await pastLoader(page)

  await toAct(page, '11-git', 0.45)
  await page.waitForTimeout(250)

  // Opacity, not Playwright visibility: an SVG group at opacity 0 still has a
  // bounding box, so toBeVisible() passes on a commit that has not landed yet
  // and the assertion proves nothing.
  const landed = () =>
    page.evaluate(
      () =>
        [...document.querySelectorAll('[data-act="11-git"] svg g')].filter(
          (g) => parseFloat(getComputedStyle(g).opacity) > 0.9,
        ).length,
    )

  const early = await landed()
  await page.screenshot({ path: '.shots/git-early.png' })

  await expect
    .poll(landed, {
      message: 'the graph never finished writing itself',
      timeout: 15_000,
    })
    .toBe(7)

  await page.screenshot({ path: '.shots/git-late.png' })
  expect(early, 'the whole history was already written on arrival').toBeLessThan(7)
})
