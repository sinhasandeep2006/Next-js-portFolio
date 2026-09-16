import { test, expect } from '@playwright/test'
import { pastLoader } from './helpers'

test.setTimeout(180_000)

/**
 * Accessibility regressions that only show up in a real browser.
 *
 * The palette's contrast is guarded by a unit test, but that proves the tokens
 * are sound — not that components actually use them. These check the rendered
 * page: what colour text ended up, whether focus is visible, and whether the
 * small links can be hit.
 */

/** WCAG 2.1 relative luminance and contrast ratio, from an rgb() string. */
function contrastOf(fg: string, bg: string): number {
  const parse = (s: string) => (s.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number)
  const lum = (c: number[]) =>
    c
      .map((v) => {
        const x = v / 255
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
      })
      .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0)
  const [hi, lo] = [lum(parse(fg)), lum(parse(bg))].sort((a, b) => b - a)
  return (hi + 0.05) / (lo + 0.05)
}

test('every visible text run on the opening screen clears AA', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await pastLoader(page)
  await page.waitForTimeout(800)

  const samples = await page.evaluate(() => {
    const out: { text: string; color: string; size: number }[] = []
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    let n: Node | null
    while ((n = walk.nextNode())) {
      const text = (n.textContent ?? '').trim()
      if (!text) continue
      const el = n.parentElement
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      if (r.bottom < 0 || r.top > window.innerHeight) continue
      const cs = getComputedStyle(el)
      // Elements mid-fade are not what this test is about.
      if (parseFloat(cs.opacity) < 0.95) continue
      out.push({ text: text.slice(0, 40), color: cs.color, size: parseFloat(cs.fontSize) })
    }
    return out
  })

  expect(samples.length, 'nothing rendered to check').toBeGreaterThan(5)

  const ground = 'rgb(7, 7, 14)'
  const failures = samples
    .map((s) => ({ ...s, ratio: contrastOf(s.color, ground) }))
    // Large text is held to 3:1; everything else to 4.5:1.
    .filter((s) => s.ratio < (s.size >= 24 ? 3 : 4.5))
    .map((s) => `"${s.text}" ${s.color} @${s.size}px = ${s.ratio.toFixed(2)}:1`)

  expect(failures, `low-contrast text:\n${failures.join('\n')}`).toEqual([])
})

test('keyboard focus is visible', async ({ page }) => {
  await page.goto('/')
  await pastLoader(page)

  await page.keyboard.press('Tab')
  const focused = await page.evaluate(() => {
    const el = document.activeElement
    if (!el || el === document.body) return null
    const cs = getComputedStyle(el)
    return { tag: el.tagName, outlineWidth: cs.outlineWidth, outlineStyle: cs.outlineStyle }
  })

  expect(focused, 'Tab did not move focus to anything').not.toBeNull()
  expect(focused!.outlineStyle).not.toBe('none')
  expect(parseFloat(focused!.outlineWidth)).toBeGreaterThanOrEqual(2)
})

test('small text links still offer a 44px hit area', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await pastLoader(page)
  await page.waitForTimeout(600)

  const heights = await page.evaluate(() =>
    [...document.querySelectorAll('.link-inline')].map((el) => {
      const after = getComputedStyle(el, '::after')
      // The hit area is the pseudo-element, not the text box.
      const grow = Math.abs(parseFloat(after.top || '0')) + Math.abs(parseFloat(after.bottom || '0'))
      return el.getBoundingClientRect().height + grow
    }),
  )

  expect(heights.length, 'no .link-inline targets found').toBeGreaterThan(0)
  for (const h of heights) expect(h).toBeGreaterThanOrEqual(44)
})
