/**
 * MN2-1181 / MN2-1187 — the stripped shell, and pills / card tabs on a phone.
 *
 * Run against the playground: `npm run dev`, then
 *   PLAYGROUND_URL=http://localhost:1310 npx playwright test tests/phone-overflow.spec.ts
 */
import { test, expect } from '@playwright/test'

const BASE = process.env.PLAYGROUND_URL ?? 'http://localhost:1310'

for (const width of [390, 768, 1440]) {
  test.describe(`@ ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } })

    test('empty tabs and apps leave no band, and a plain app name', async ({ page }) => {
      await page.goto(`${BASE}/minimal?notabs=1&noapps=1`)
      await page.waitForSelector('.natca-shell')
      await expect(page.locator('.natca-shell-tabs')).toBeHidden()
      await expect(page.locator('.natca-shell-app-chip')).toHaveCount(0)
      const label = page.locator('.natca-shell-app-label')
      await expect(label).toHaveText('PayChecker')
      await expect(label).toBeVisible()
      expect(await label.evaluate((el) => [el.tagName, el.getAttribute('role'), el.getAttribute('tabindex')])).toEqual(['SPAN', null, null])
    })

    test('a shell with tabs and apps keeps both', async ({ page }) => {
      await page.goto(`${BASE}/minimal`)
      await expect(page.locator('.natca-shell-tabs')).toBeVisible()
      await expect(page.locator('.natca-shell-app-chip')).toBeVisible()
      await expect(page.locator('.natca-shell-app-label')).toHaveCount(0)
    })

    test('every pill is inside its row', async ({ page }) => {
      await page.goto(`${BASE}/admin/phone-overflow`)
      await page.waitForSelector('.natca-pills')
      const rows = await page.locator('.natca-pills').evaluateAll((els) => els.map((el) => {
        const box = el.getBoundingClientRect()
        const pills = Array.from(el.children).map((c) => c.getBoundingClientRect())
        return {
          count: pills.length,
          outside: pills.filter((p) => p.left < box.left || p.right > Math.min(box.right, window.innerWidth)).length,
          shortest: Math.min(...pills.map((p) => p.height)),
        }
      }))
      for (const row of rows) {
        expect(row.count).toBe(6)
        expect(row.outside).toBe(0)
        if (width <= 768) expect(row.shortest).toBeGreaterThanOrEqual(36)
      }
    })

    test('card tabs show arrows only when they overflow', async ({ page }) => {
      await page.goto(`${BASE}/admin/phone-overflow`)
      const long = page.locator('[data-test="long-card"]')
      const arrows = '.v-slide-group__prev, .v-slide-group__next'
      await expect(long.getByRole('tab', { name: 'Case' })).toBeVisible()
      await expect(long.locator(arrows)).toHaveCount(width === 390 ? 2 : 0)
      await expect(page.locator('[data-test="short-card"]').locator(arrows)).toHaveCount(0)
      if (width === 390) {
        const last = long.getByRole('tab', { name: 'Timeline' })
        await expect(last).not.toBeInViewport()
        for (let i = 0; i < 4; i++) await long.locator('.v-slide-group__next').click()
        await expect(last).toBeInViewport()
      }
    })
  })
}
