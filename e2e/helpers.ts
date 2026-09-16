import type { Page } from '@playwright/test'

/**
 * Waits for the entry loader to finish and unmount.
 *
 * Every test that asserts against the site itself must go through this: the
 * loader covers the viewport for its minimum duration, so assertions made
 * before it clears are testing the loader, not the page beneath it.
 */
export async function pastLoader(page: Page) {
  await page.locator('[data-loader]').waitFor({ state: 'detached', timeout: 20_000 })
}
