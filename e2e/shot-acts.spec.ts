import { test } from '@playwright/test'
import { pastLoader } from './helpers'

test.setTimeout(540_000)

/**
 * Acts past the identity sequence, each captured at two points in its own
 * scroll range: early enough to catch the chapter title, and late enough to
 * catch the content it hands over to.
 */
const ACTS = [
  '06-experience',
  '07-projects',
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

test('every act renders', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await pastLoader(page)

  for (const id of ACTS) {
    for (const [tag, at] of [
      ['a', 0.12],
      ['b', 0.62],
      // The handover: the outgoing act must already be fading here, or the
      // next act slides over content that is still fully legible.
      ['c', 0.95],
    ] as const) {
      // Position by the act's own measured range, so the capture tracks the
      // act's progress rather than a guessed pixel offset.
      await page.evaluate(
        ([actId, frac]) => {
          const el = document.querySelector(`[data-act="${actId}"]`) as HTMLElement | null
          if (!el) throw new Error(`act ${actId} not mounted`)
          const span = el.offsetHeight + window.innerHeight
          window.scrollTo({ top: el.offsetTop - window.innerHeight + span * frac, behavior: 'instant' })
        },
        [id, at] as [string, number],
      )
      await page.waitForTimeout(700)
      await page.screenshot({ path: `.shots/act-${id}-${tag}.png` })
    }
  }
})
