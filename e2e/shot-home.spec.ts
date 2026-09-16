import { test, expect } from '@playwright/test'
import { pastLoader } from './helpers'

test.setTimeout(90_000)

test('home frames', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await pastLoader(page)

  // The decode must start only once the loader clears, or nobody sees it.
  await page.waitForTimeout(600)
  await page.screenshot({ path: '.shots/home-decoding.png' })

  await page.waitForTimeout(3000)
  await page.screenshot({ path: '.shots/home.png' })
})

test.skip('the ascii decode is still running when the loader clears', async ({ page }) => {
  await page.goto('/')
  await pastLoader(page)

  const grid = () => page.locator('[data-ascii-portrait]').innerText()
  const early = await grid()
  await page.waitForTimeout(2800)
  const settled = await grid()

  expect(early, 'decode had already finished behind the loader').not.toBe(settled)
})
