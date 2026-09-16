import { test } from '@playwright/test'
import { pastLoader } from './helpers'

test.setTimeout(180_000)

/**
 * Walks the identity thread and captures each beat of the particle chain:
 * scattered -> lattice -> portrait -> burst -> project plane.
 *
 * The burst is sampled densely, because a staggered bombardment only shows
 * itself mid-flight — its start and end look much like a uniform lerp.
 */
test('3d identity thread', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await pastLoader(page)

  const beats: [string, number][] = [
    ['3d-01-scattered', 1500],
    ['3d-02-lattice', 3200],
    ['3d-03-forming', 5000],
    ['3d-04-portrait', 6700],
    ['3d-05-burst-early', 7150],
    ['3d-06-burst-mid', 7500],
    ['3d-07-burst-late', 7900],
    ['3d-08-shattered', 8600],
  ]

  for (const [name, y] of beats) {
    await page.evaluate((v) => window.scrollTo(0, v), y)
    await page.waitForTimeout(1400)
    await page.screenshot({ path: `.shots/${name}.png` })
  }
})
