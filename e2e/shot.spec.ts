import { test } from '@playwright/test'

const at = async (page: any, y: number, name: string) => {
  await page.evaluate((v: number) => window.scrollTo(0, v), y)
  await page.waitForTimeout(1600)
  await page.screenshot({ path: `.shots/${name}.png` })
}

test.setTimeout(120_000)

test('capture journey', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.waitForTimeout(2500)
  await at(page, 3400, 'data')
  await at(page, 5600, 'portrait-mid')
  await at(page, 6700, 'portrait')
  await at(page, 7900, 'shatter')
})
