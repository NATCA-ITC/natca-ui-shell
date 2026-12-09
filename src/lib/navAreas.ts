import type { RouteLocationRaw } from 'vue-router'
import type { NatcaBreadcrumb, NatcaNavArea, NatcaNavPage, NatcaNavSection } from '../types'

/** Path string of a `to`, for prefix matching. Named routes cannot be matched by prefix and yield ''. */
export function navRoutePath(to: RouteLocationRaw | undefined): string {
  if (!to) return ''
  return typeof to === 'string' ? to : ((to as { path?: string }).path ?? '')
}

/**
 * Length of `prefix` when it selects `routePath`, else -1. A prefix selects the
 * route it equals and every route beneath it at a `/` boundary: `/admin/members`
 * selects `/admin/members/42` but not `/admin/members-archive`. A prefix that
 * already ends in `/` selects only routes beneath it.
 */
export function navPrefixLength(prefix: string, routePath: string): number {
  if (!prefix) return -1
  const hit = routePath === prefix || routePath.startsWith(prefix.endsWith('/') ? prefix : prefix + '/')
  return hit ? prefix.length : -1
}

/**
 * How strongly `page` claims `routePath`: the longest of its `to` path and its
 * `match` prefixes that selects the route, or -1 when none does (NAT-2897).
 */
export function navPageMatchLength(page: NatcaNavPage, routePath: string): number {
  let best = navPrefixLength(navRoutePath(page.to), routePath)
  for (const m of page.match ?? []) best = Math.max(best, navPrefixLength(m, routePath))
  return best
}

export interface NatcaNavMatch {
  area: NatcaNavArea
  page: NatcaNavPage
}

/**
 * The page whose route is the LONGEST prefix of `routePath`, across every
 * area — the same rule NatcaSidebar and NatcaTabNav use, so a rail app and a
 * sidebar app light the same item for the same URL. `/admin/members/42`
 * matches `/admin/members`, never `/admin`. A page's `match` prefixes compete
 * in the same contest as every `to` (NAT-2897): longest wins, whichever kind
 * it is; on an exact tie the earlier page wins. No match → undefined (the
 * rail shows no active area and no panel).
 */
export function findActiveNavPage(areas: NatcaNavArea[], routePath: string): NatcaNavMatch | undefined {
  let best: NatcaNavMatch | undefined
  let bestLen = -1
  for (const area of areas) {
    for (const page of area.pages) {
      const len = navPageMatchLength(page, routePath)
      if (len > bestLen) { best = { area, page }; bestLen = len }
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
      loose.items.push({ id: p.id, label: area.label, icon: area.icon, to: p.to, match: p.match, badge: p.badge })
    }
  }
  return out
}
