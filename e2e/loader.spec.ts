import { test, expect } from '@playwright/test'

test('loader shows a rising count then reveals the site', async ({ page }) => {
  await page.goto('/')
  const loader = page.locator('[data-loader]')
  await expect(loader).toBeVisible()
  await expect(loader).toContainText('Loading')

  // It must clear itself without any interaction.
  await expect(loader).toHaveCount(0, { timeout: 15_000 })
  await expect(page.getByRole('heading', { level: 1 })).toContainText('SANDEEP')
})

test('scrolling is held while the loader is up', async ({ page }) => {
  await page.goto('/')
  // Wait for hydration, not just markup: the loader ships in the server HTML,
  // so its element exists before the effect that locks scrolling has run.
  await page.locator('body[data-loading="true"]').waitFor()
  const overflowY = await page.evaluate(() => getComputedStyle(document.body).overflowY)
  expect(overflowY).toBe('hidden')
})

test('scrolling is released once the loader has gone', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-loader]')).toHaveCount(0, { timeout: 15_000 })
  const overflowY = await page.evaluate(() => getComputedStyle(document.body).overflowY)
  expect(overflowY).not.toBe('hidden')
})

test('reduced motion skips the entry gate entirely', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.goto('/')
  await expect(page.locator('[data-loader]')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('SANDEEP')
  await ctx.close()
})

