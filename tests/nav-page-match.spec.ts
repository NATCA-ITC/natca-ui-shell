/**
 * NAT-2897 — `NatcaNavPage.match`: extra route prefixes that also select a page.
 *
 * The playground mirrors mn's real shape: Import Employer Data sits at
 * /rail/employer-data (a prefix of every Employer Data route), Member Finances
 * at /rail/employer-data/members/finances with
 * match: ['/rail/employer-data/members/'], and the detail route
 * /rail/employer-data/members/:id/finances is under neither `to`.
 *
 * Measured from the DOM (aria-current, crumbs), plus the exported helpers
 * imported from the dev server's own module graph — so the "without match,
 * Import wins" baseline is reproduced, not asserted from memory.
 *
 * Run against the playground: `npm run dev`, then
 *   PLAYGROUND_URL=http://localhost:1310 npx playwright test tests/nav-page-match.spec.ts
 */
import { test, expect, type Page } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

test.use({ launchOptions: { executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' } })

const BASE = process.env.PLAYGROUND_URL ?? 'http://localhost:1310'
// The playground's Vite root is playground/; src/ is served through /@fs/.
const LIB = `/@fs${path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/lib/navAreas.ts')}`

async function open(page: Page, url: string, width = 1440) {
  await page.setViewportSize({ width, height: 820 })
  await page.goto(`${BASE}${url}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.natca-shell-content', { timeout: 30_000 })
  await page.waitForTimeout(400)
}

const crumbs = (page: Page) => page.evaluate(() =>
  Array.from(document.querySelectorAll('.natca-shell-breadcrumb a, .natca-shell-breadcrumb .natca-shell-current')).map((e) => e.textContent!.trim()))
const activeArea = (page: Page) => page.locator('.natca-shell-rail-item[aria-current="true"]')
const activePage = (page: Page) => page.locator('.natca-shell-panel a[aria-current="page"]')

test.describe('NatcaNavPage.match', () => {
  const errors: string[] = []
  test.beforeEach(({ page }) => {
    page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(`${m.text()} @ ${m.location().url}`) })
    page.on('pageerror', (e) => errors.push(String(e)))
  })
  test.afterAll(() => { expect(errors, 'console errors').toEqual([]) })

  test('a detail route selected via match lights its page, area, panel and crumbs', async ({ page }) => {
    await open(page, '/rail/employer-data/members/42/finances?pin=0')
    await expect(activeArea(page)).toHaveAttribute('aria-label', 'Employer Data')
    await expect(page.locator('.natca-shell-panel')).toHaveCount(1)
    await expect(activePage(page)).toHaveText(/Member Finances/)
    await expect(activePage(page)).toHaveCount(1)
    expect(await crumbs(page)).toEqual(['Home', 'Admin', 'Employer Data', 'Member Finances'])
  })

  test('a longer `to` on another page beats a shorter `match`', async ({ page }) => {
    // /rail/employer-data/members/lookup: Member Finances' match (28 chars) and
    // Member Lookup's to (35 chars) both select it; Import's to (20) too.
    await open(page, '/rail/employer-data/members/lookup?pin=0')
    await expect(activeArea(page)).toHaveAttribute('aria-label', 'Employer Data')
    await expect(activePage(page)).toHaveText(/Member Lookup/)
    await expect(activePage(page)).toHaveCount(1)
    expect(await crumbs(page)).toEqual(['Home', 'Admin', 'Employer Data', 'Member Lookup'])
  })

  test('pages without match behave as before', async ({ page }) => {
    await open(page, '/rail/employer-data?pin=0')
    await expect(activeArea(page)).toHaveAttribute('aria-label', 'Import Employer Data')
    await expect(page.locator('.natca-shell-panel')).toHaveCount(0)
    expect(await crumbs(page)).toEqual(['Home', 'Admin', 'Import Employer Data'])
    await open(page, '/rail/review-queue?pin=0')
    await expect(activeArea(page)).toHaveAttribute('aria-label', 'Employer Data')
    await expect(activePage(page)).toHaveText(/Review Queue/)
    // a nested route under a plain `to` still resolves by prefix
    await open(page, '/rail/teams/42?pin=0')
    await expect(activeArea(page)).toHaveAttribute('aria-label', 'Organization')
    await expect(activePage(page)).toHaveText(/Teams/)
  })

  test('helpers: the bug reproduces without match; tie-break and slash rules', async ({ page }) => {
    await open(page, '/rail/overview')
    const r = await page.evaluate(async (libUrl) => {
      const lib = await import(libUrl)
      const { railAreas } = await import('/railAreas.ts' as string)
      const pick = (areas: any[], p: string) => { const m = lib.findActiveNavPage(areas, p); return m ? `${m.area.id}/${m.page.id}` : null }
      const detail = '/rail/employer-data/members/42/finances'
      const stripped = railAreas.map((a: any) => ({ ...a, pages: a.pages.map(({ match, ...p }: any) => p) }))
      const tie = [
        { id: 'a', label: 'A', icon: 'x', pages: [{ id: 'first', label: '1', to: '/x/y', match: [] }] },
        { id: 'b', label: 'B', icon: 'x', pages: [{ id: 'second', label: '2', to: '/z', match: ['/x/y'] }] },
      ]
      return {
        withMatch: pick(railAreas, detail),
        withoutMatch: pick(stripped, detail),
        crumbsWithMatch: lib.navAreaBreadcrumbs(railAreas, detail, []).map((c: any) => c.label),
        tie: pick(tie, '/x/y/1'),
        slashEnded: [lib.navPrefixLength('/a/', '/a'), lib.navPrefixLength('/a/', '/a/b'), lib.navPrefixLength('/a', '/ab')],
        noMatchLen: lib.navPageMatchLength({ id: 'p', label: 'p', to: '/q' }, '/q/1'),
      }
    }, LIB)
    expect(r.withoutMatch).toBe('import/import') // the NAT-2897 bug, reproduced
    expect(r.withMatch).toBe('employer-data/member-finances')
    expect(r.crumbsWithMatch).toEqual(['Employer Data', 'Member Finances'])
    expect(r.tie).toBe('a/first') // equal length → earlier page, as before
    expect(r.slashEnded).toEqual([-1, 3, -1])
    expect(r.noMatchLen).toBe(2)
  })

  test('phone drawer lights the page match selected', async ({ page }) => {
    await open(page, '/rail/employer-data/members/42/finances', 375)
    await page.click('.natca-shell-breadcrumb-hamburger')
    await page.waitForTimeout(400)
    const lit = page.locator('.natca-shell-sidebar .natca-shell-nav-link.natca-shell-active')
    await expect(lit).toHaveCount(1)
    await expect(lit).toHaveText(/Member Finances/)
  })
})
