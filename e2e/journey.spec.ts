import { test, expect } from '@playwright/test'
import { pastLoader } from './helpers'

test('opening screen renders calm and complete', async ({ page }) => {
  await page.goto('/')
  await pastLoader(page)

  const act = page.locator('[data-act="01-identity"]')
  await expect(act).toHaveAttribute('data-act-state', 'complete')
  await expect(act.getByRole('heading', { level: 1 })).toContainText('SANDEEP')
  await expect(page.getByText('SCROLL TO INITIALIZE')).toBeVisible()
})

test('chapter indicator starts at the first chapter', async ({ page }) => {
  await page.goto('/')
  await pastLoader(page)
  await expect(page.locator('[data-chapter]')).toHaveAttribute('data-chapter', 'IDENTITY')
})

test('page does not scroll horizontally at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')

  // Checked twice: the loader is a full-viewport layer of its own, and the
  // site beneath it has entirely different content. Either can overflow.
  const overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )

  await page.locator('[data-loader]').waitFor()
  expect(await overflow(), 'loader overflows at phone width').toBeLessThanOrEqual(1)

  await pastLoader(page)
  expect(await overflow(), 'page overflows at phone width').toBeLessThanOrEqual(1)
})

test('the identity canvas is the only WebGL context at load', async ({ page }) => {
  await page.goto('/')
  await pastLoader(page)
  await expect(page.locator('canvas')).toHaveCount(1)
})

