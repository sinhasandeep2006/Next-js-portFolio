import { test } from '@playwright/test'
test.setTimeout(90_000)

test('loader frames', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('body[data-loading="true"]').waitFor()

  for (const [wait, name] of [
    [400, 'loader-a'],
    [900, 'loader-b'],
    [900, 'loader-c'],
    [900, 'loader-d'],
  ] as const) {
    await page.waitForTimeout(wait)
    await page.screenshot({ path: `.shots/${name}.png` })
  }
})
