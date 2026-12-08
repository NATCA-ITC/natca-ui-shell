import type { RouteLocationRaw } from 'vue-router'
import type { NatcaBreadcrumb, NatcaNavArea, NatcaNavPage, NatcaNavSection } from '../types'

/** Path string of a `to`, for prefix matching. Named routes cannot be matched by prefix and yield ''. */
export function navRoutePath(to: RouteLocationRaw | undefined): string {
  if (!to) return ''
  return typeof to === 'string' ? to : ((to as { path?: string }).path ?? '')
}

export interface NatcaNavMatch {
  area: NatcaNavArea
  page: NatcaNavPage
}

/**
 * The page whose route is the LONGEST prefix of `routePath`, across every
 * area — the same rule NatcaSidebar and NatcaTabNav use, so a rail app and a
 * sidebar app light the same item for the same URL. `/admin/members/42`
 * matches `/admin/members`, never `/admin`. No match → undefined (the rail
 * shows no active area and no panel).
 */
export function findActiveNavPage(areas: NatcaNavArea[], routePath: string): NatcaNavMatch | undefined {
  let best: NatcaNavMatch | undefined
  let bestLen = -1
  for (const area of areas) {
    for (const page of area.pages) {
      const p = navRoutePath(page.to)
      if (!p) continue
      const hit = routePath === p || routePath.startsWith(p.endsWith('/') ? p : p + '/')
      if (hit && p.length > bestLen) { best = { area, page }; bestLen = p.length }
    }
  }
  return best
}

/**
 * Root crumbs + Area (only when the area has more than one page) + Page.
 * The Area crumb links to the area's first page. The Page crumb is current
 * (no `to`). With no match only the root is returned.
 */
export function navAreaBreadcrumbs(
  areas: NatcaNavArea[],
  routePath: string,
  root: NatcaBreadcrumb[] = [],
): NatcaBreadcrumb[] {
  const match = findActiveNavPage(areas, routePath)
  if (!match) return [...root]
  const trail: NatcaBreadcrumb[] = [...root]
  if (match.area.pages.length > 1) trail.push({ label: match.area.label, to: match.area.pages[0].to })
  trail.push({ label: match.page.label })
  return trail
}

/**
 * Flatten areas into `NatcaNavSection`s for the phone drawer (NatcaSidebar).
 * A multi-page area becomes a titled section; a run of single-page areas
 * becomes one untitled section so the order the app gave is preserved.
 */
export function navAreasToSections(areas: NatcaNavArea[]): NatcaNavSection[] {
  const out: NatcaNavSection[] = []
  let loose: NatcaNavSection | null = null
  for (const area of areas) {
    if (area.pages.length > 1) {
      loose = null
      out.push({ title: area.label, items: area.pages.map(p => ({ ...p })) })
    } else if (area.pages.length === 1) {
      if (!loose) { loose = { title: '', items: [] }; out.push(loose) }
      const p = area.pages[0]
      loose.items.push({ id: p.id, label: area.label, icon: area.icon, to: p.to, badge: p.badge })
    }
  }
  return out
}
