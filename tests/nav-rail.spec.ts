/**
 * NAT-2895 / mn R455 — navigation rail + secondary panel (rail mode).
 *
 * Measured with bounding rects and computed styles, never by eye:
 *   - collapsed rail is 56px of layout; the panel (240px) appears only for a
 *     multi-page area; content starts at 296px;
 *   - hover and keyboard focus widen the rail to 232px as an OVERLAY: the slot
 *     stays 56px and the content's left edge does not move; a shadow is drawn;
 *   - the sidebar control (bottom of the rail) offers Expanded / Collapsed /
 *     Expand on hover as menuitemradio: Expanded is 232px of layout (content
 *     at 472px), Collapsed never widens, the choice persists across a reload,
 *     and a beta.39/40 stored '1' still reads as Expanded;
 *   - picking an area routes to its first page and closes a hover-expanded rail;
 *   - a single-page area shows no panel and drops its Area crumb;
 *   - an explicit `breadcrumbs` prop beats the derived trail;
 *   - the viewport-function pin default is unpinned at 1024 and pinned at 1440;
 *   - at 768px the rail is gone and the NAT-2882 drawer (hamburger + scrim)
 *     carries the flattened areas;
 *   - a `sidebarSections` app (/admin) renders exactly as before: docked
 *     240px sidebar, hamburger, no rail;
 *   - a11y: rail items are buttons with aria-label, active one aria-current;
 *     the panel is a nav with aria-current="page"; no console errors.
 *
 * Also writes the PR screenshots to docs/screenshots/nav-rail/.
 *
 * Run against the playground: `npm run dev`, then
 *   PLAYGROUND_URL=http://localhost:1310 npx playwright test tests/nav-rail.spec.ts
 */
import { test, expect, type Page } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

test.use({ launchOptions: { executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' } })

const BASE = process.env.PLAYGROUND_URL ?? 'http://localhost:1310'
const SHOTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/screenshots/nav-rail')

async function open(page: Page, url: string, opts: { theme?: 'light' | 'dark'; width?: number; height?: number } = {}) {
  await page.setViewportSize({ width: opts.width ?? 1440, height: opts.height ?? 820 })
  await page.addInitScript((theme) => {
    localStorage.setItem('natca-theme', theme)
  }, opts.theme ?? 'dark')
  await page.goto(`${BASE}${url}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.natca-shell-content', { timeout: 30_000 })
  await page.waitForTimeout(400) // transitions are 200ms
}

const left = (page: Page, sel: string) => page.evaluate((s) => document.querySelector(s)!.getBoundingClientRect().left, sel)
const width = (page: Page, sel: string) => page.evaluate((s) => document.querySelector(s)!.getBoundingClientRect().width, sel)
const crumbs = (page: Page) => page.evaluate(() =>
  Array.from(document.querySelectorAll('.natca-shell-breadcrumb a, .natca-shell-breadcrumb .natca-shell-current')).map((e) => e.textContent!.trim()))

test.describe('rail mode', () => {
  const errors: string[] = []
  test.beforeEach(({ page }) => {
    page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(`${m.text()} @ ${m.location().url}`) })
    page.on('pageerror', (e) => errors.push(String(e)))
  })
  test.afterAll(() => { expect(errors, 'console errors').toEqual([]) })

  test('collapsed geometry, panel, crumbs, a11y', async ({ page }) => {
    await open(page, '/rail/review-queue?pin=0')
    expect(await width(page, '.natca-shell-rail-slot')).toBe(56)
    expect(await width(page, '.natca-shell-rail')).toBe(56)
    expect(await width(page, '.natca-shell-panel')).toBe(240)
    expect(await left(page, '.natca-shell-content')).toBe(296)
    expect(await crumbs(page)).toEqual(['Home', 'Admin', 'Employer Data', 'Review Queue'])
    await expect(page.locator('.natca-shell-breadcrumb-hamburger')).toHaveCount(0)
    await expect(page.locator('.natca-shell-rail-item[aria-current="true"]')).toHaveAttribute('aria-label', 'Employer Data')
    expect(await page.locator('.natca-shell-rail-list .natca-shell-rail-item').evaluateAll((els) => els.every((e) => e.tagName === 'BUTTON' && !!e.getAttribute('aria-label')))).toBe(true)
    await expect(page.locator('nav.natca-shell-panel')).toHaveAttribute('aria-label', 'Employer Data pages')
    await expect(page.locator('.natca-shell-panel a[aria-current="page"]')).toHaveText(/Review Queue/)
    await expect(page.locator('.natca-shell-rail-control')).toHaveAttribute('aria-label', 'Sidebar control')
    expect(await page.locator('.natca-shell-rail-sep').count()).toBe(1)
    // collapsed: labels invisible
    expect(await page.locator('.natca-shell-rail-label').first().evaluate((e) => getComputedStyle(e).opacity)).toBe('0')
  })

  test('hover overlays without reflow; focus opens; Escape closes', async ({ page }) => {
    await open(page, '/rail/review-queue?pin=0')
    const contentLeft = await left(page, '.natca-shell-content')
    await page.hover('.natca-shell-rail')
    await page.waitForTimeout(350)
    expect(await width(page, '.natca-shell-rail')).toBe(232)
    expect(await width(page, '.natca-shell-rail-slot')).toBe(56)
    expect(await left(page, '.natca-shell-content')).toBe(contentLeft)
    expect(await page.locator('.natca-shell-rail').evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none')
    expect(await page.locator('.natca-shell-rail-label').first().evaluate((e) => getComputedStyle(e).opacity)).toBe('1')
    // the count badge shows for multi-page areas only
    expect(await page.locator('.natca-shell-rail-count').allTextContents()).toEqual(['5', '17', '8', '3']) // Employer Data: the mockup's 16 + the NAT-2897 Member Lookup
    await page.mouse.move(900, 500)
    await page.waitForTimeout(350)
    expect(await width(page, '.natca-shell-rail')).toBe(56)
    // keyboard
    await page.focus('.natca-shell-rail-item >> nth=0')
    await page.waitForTimeout(350)
    expect(await width(page, '.natca-shell-rail')).toBe(232)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(350)
    expect(await width(page, '.natca-shell-rail')).toBe(56)
  })

  test('sidebar control: three modes, choice persists, legacy value still read', async ({ page }) => {
    const choose = async (label: string) => {
      await page.click('.natca-shell-rail-control')
      await page.locator('.natca-shell-rail-menu [role="menuitemradio"]', { hasText: new RegExp(`^\\s*${label}\\s*$`) }).click()
      await page.mouse.move(900, 500)
      await page.waitForTimeout(400)
    }
    await open(page, '/rail/review-queue?pin=0')
    await page.click('.natca-shell-rail-control')
    const menu = page.locator('.natca-shell-rail-menu')
    await expect(menu).toBeVisible()
    await expect(menu.locator('.natca-shell-rail-menu-title')).toHaveText('Sidebar control')
    expect((await menu.locator('[role="menuitemradio"]').allTextContents()).map((t) => t.trim())).toEqual(['Expanded', 'Collapsed', 'Expand on hover'])
    await expect(menu.locator('[aria-checked="true"]')).toHaveText(/Expand on hover/)
    await page.keyboard.press('Escape')

    // Expanded: 232px of layout, persisted, survives a reload
    await choose('Expanded')
    expect(await width(page, '.natca-shell-rail-slot')).toBe(232)
    expect(await left(page, '.natca-shell-content')).toBe(472)
    expect(await page.evaluate(() => localStorage.getItem('natca-rail-pinned:mn'))).toBe('expanded')
    await page.goto(`${BASE}/rail/review-queue`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.natca-shell-rail')
    await page.waitForTimeout(400)
    expect(await width(page, '.natca-shell-rail-slot')).toBe(232)

    // Collapsed: 56px, and hover does NOT widen it; labels stay as hover titles
    await choose('Collapsed')
    expect(await width(page, '.natca-shell-rail-slot')).toBe(56)
    await page.hover('.natca-shell-rail-item[aria-label="Organization"]')
    await page.waitForTimeout(350)
    expect(await width(page, '.natca-shell-rail')).toBe(56)
    await expect(page.locator('.natca-shell-rail-item[aria-label="Organization"]')).toHaveAttribute('title', 'Organization')
    await page.focus('.natca-shell-rail-item[aria-label="Organization"]')
    await page.waitForTimeout(350)
    expect(await width(page, '.natca-shell-rail')).toBe(56)
    expect(await page.evaluate(() => localStorage.getItem('natca-rail-pinned:mn'))).toBe('collapsed')

    // Expand on hover: widens over the page, content does not move
    await choose('Expand on hover')
    await page.hover('.natca-shell-rail')
    await page.waitForTimeout(350)
    expect(await width(page, '.natca-shell-rail')).toBe(232)
    expect(await left(page, '.natca-shell-content')).toBe(296)
    expect(await page.evaluate(() => localStorage.getItem('natca-rail-pinned:mn'))).toBe('hover')

    // A value stored by beta.39/40 still reads
    await page.evaluate(() => localStorage.setItem('natca-rail-pinned:mn', '1'))
    await page.goto(`${BASE}/rail/review-queue`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.natca-shell-rail')
    await page.waitForTimeout(400)
    expect(await width(page, '.natca-shell-rail-slot')).toBe(232)
  })

  test('picking an area routes to its first page and closes an unpinned rail; single-page area has no panel', async ({ page }) => {
    await open(page, '/rail/review-queue?pin=0')
    await page.hover('.natca-shell-rail')
    await page.waitForTimeout(300)
    await page.click('.natca-shell-rail-item[aria-label="Organization"]')
    await page.waitForURL('**/rail/teams')
    await page.waitForTimeout(350)
    expect(await crumbs(page)).toEqual(['Home', 'Admin', 'Organization', 'Teams'])
    await expect(page.locator('.natca-shell-panel a[aria-current="page"]')).toHaveText(/Teams/)
    // mouse is still over the rail after the click; move away and it must be closed
    await page.mouse.move(900, 500)
    await page.waitForTimeout(350)
    expect(await width(page, '.natca-shell-rail')).toBe(56)
    // single-page area
    await page.hover('.natca-shell-rail')
    await page.click('.natca-shell-rail-item[aria-label="Import Employer Data"]')
    await page.waitForURL('**/rail/employer-data')
    await page.waitForTimeout(350)
    await expect(page.locator('.natca-shell-panel')).toHaveCount(0)
    expect(await left(page, '.natca-shell-content')).toBe(56)
    expect(await crumbs(page)).toEqual(['Home', 'Admin', 'Import Employer Data'])
    await expect(page.locator('.natca-shell-rail-item[aria-current="true"]')).toHaveAttribute('aria-label', 'Import Employer Data')
  })

  test('explicit breadcrumbs win over the derived trail; nested route keeps the area active', async ({ page }) => {
    await open(page, '/rail/teams/42?pin=0')
    expect(await crumbs(page)).toEqual(['Home', 'Admin', 'Organization', 'Teams', '42'])
    await expect(page.locator('.natca-shell-rail-item[aria-current="true"]')).toHaveAttribute('aria-label', 'Organization')
    await expect(page.locator('.natca-shell-panel a[aria-current="page"]')).toHaveText(/Teams/)
  })

  test('viewport pin default: unpinned at 1024, pinned at 1440 (no stored choice)', async ({ page }) => {
    await page.addInitScript(() => localStorage.removeItem('natca-rail-pinned:mn'))
    await open(page, '/rail/review-queue', { width: 1024 })
    expect(await width(page, '.natca-shell-rail-slot')).toBe(56)
    expect(await left(page, '.natca-shell-content')).toBe(296)
    await page.setViewportSize({ width: 1440, height: 820 })
    await page.waitForTimeout(400)
    expect(await width(page, '.natca-shell-rail-slot')).toBe(232)
    // ?pin=1 forces pinned at 1024 too (the app's explicit default)
    await open(page, '/rail/review-queue?pin=1', { width: 1024 })
    expect(await width(page, '.natca-shell-rail-slot')).toBe(232)
    expect(await left(page, '.natca-shell-content')).toBe(472)
  })

  test('phone: rail gone, drawer carries the flattened areas', async ({ page }) => {
    await open(page, '/rail/review-queue?pin=0', { width: 375, height: 812 })
    await expect(page.locator('.natca-shell-rail')).toHaveCount(0)
    await expect(page.locator('.natca-shell-panel')).toHaveCount(0)
    const burger = page.locator('.natca-shell-breadcrumb-hamburger')
    await expect(burger).toHaveCount(1)
    await expect(burger).toHaveAttribute('aria-expanded', 'false')
    await burger.click()
    await page.waitForTimeout(350)
    await expect(burger).toHaveAttribute('aria-expanded', 'true')
    expect(await left(page, '.natca-shell-sidebar')).toBe(0)
    await expect(page.locator('.natca-shell-drawer-backdrop')).toHaveCount(1)
    const titles = await page.locator('.natca-shell-sec-title').allTextContents()
    expect(titles).toEqual(['Organization', 'Employer Data', 'Seniority (SSC)', 'Updates'])
    // single-page areas are plain links with the AREA label
    await expect(page.locator('.natca-shell-nav-link', { hasText: 'Import Employer Data' })).toHaveCount(1)
    await expect(page.locator('.natca-shell-nav-link.natca-shell-active')).toHaveText(/Review Queue/)
    await page.click('.natca-shell-nav-link:has-text("Teams")')
    await page.waitForURL('**/rail/teams')
    await page.waitForTimeout(350)
    expect(await left(page, '.natca-shell-sidebar')).toBeLessThan(0)
  })

  test('sidebarSections app (/admin) is untouched', async ({ page }) => {
    await open(page, '/admin/members')
    await expect(page.locator('.natca-shell-rail')).toHaveCount(0)
    await expect(page.locator('.natca-shell-panel')).toHaveCount(0)
    expect(await width(page, '.natca-shell-sidebar')).toBe(240)
    expect(await left(page, '.natca-shell-content')).toBe(240)
    await expect(page.locator('.natca-shell-breadcrumb-hamburger')).toHaveCount(1)
    expect(await crumbs(page)).toEqual(['Hub', 'Members'])
    await page.click('.natca-shell-breadcrumb-hamburger')
    await page.waitForTimeout(400)
    expect(await width(page, '.natca-shell-sidebar')).toBe(52)
  })

  test('screenshots for the PR', async ({ page }) => {
    test.setTimeout(120_000)
    for (const theme of ['dark', 'light'] as const) {
      for (const w of [1440, 1024]) {
        const shot = (name: string) => page.screenshot({ path: path.join(SHOTS, `rail-${name}-${w}-${theme}.png`), clip: { x: 0, y: 0, width: w, height: 720 } })
        await open(page, '/rail/review-queue?pin=0', { theme, width: w, height: 720 })
        await shot('collapsed-panel')
        await page.hover('.natca-shell-rail')
        await page.waitForTimeout(350)
        await shot('hovered')
        await page.mouse.move(900, 500)
        await open(page, '/rail/review-queue?pin=expanded', { theme, width: w, height: 720 })
        await shot('pinned-panel')
        await page.click('.natca-shell-rail-control')
        await page.waitForTimeout(300)
        await shot('sidebar-control-menu')
        await page.keyboard.press('Escape')
        await open(page, '/rail/employer-data?pin=0', { theme, width: w, height: 720 })
        await shot('single-page-no-panel')
      }
    }
    await open(page, '/rail/review-queue?pin=0', { theme: 'dark', width: 375, height: 812 })
    await page.click('.natca-shell-breadcrumb-hamburger')
    await page.waitForTimeout(350)
    await page.screenshot({ path: path.join(SHOTS, 'rail-phone-drawer-375-dark.png') })
  })
})
