import type { NatcaDiscordSupportProps } from './discord'
import type { RouteLocationRaw } from 'vue-router'

export interface NatcaThemeOption {
  value: string   // theme name, e.g. 'glass'
  label?: string  // display label — defaults to title-cased value
  icon?:  string  // emoji or MDI icon name ('mdi-*' renders as <v-icon>, else inline text)
}

export interface NatcaTab {
  id: string
  label: string
  icon?: string // MDI icon name, e.g. 'mdi-account-group'
  to: RouteLocationRaw
  badge?: string | number
  /** When true, collapse to icon-only on narrow viewports before overflowing into "More".
   *  Tabs with id 'home' auto-collapse by default (convention). Requires `icon` to be set. */
  collapseToIcon?: boolean
  /** When set, the tab renders as a switcher button that opens a dropdown of children
   *  instead of navigating directly. The parent label updates to reflect the active child
   *  (longest-prefix match). Children are flat router-links — nested switchers are not supported. */
  children?: NatcaTab[]
  /** Render this tab as a bordered "chip" button instead of an underline tab.
   *  Intended for leading controls (Home / area switcher) and trailing actions
   *  (Admin). The active state fills instead of underlining. Default: 'tab'. */
  variant?: 'tab' | 'button'
  /** Push this tab — and any tabs after it — to the trailing (right) edge of
   *  the bar (via margin-left: auto, same mechanism as the "More" button). */
  align?: 'start' | 'end'
  /** Render a thin vertical divider ("pipe") immediately after this tab, e.g.
   *  to separate a leading control from the content tabs. */
  dividerAfter?: boolean
}

export interface NatcaNavItem {
  id: string
  label: string
  icon?: string
  to?: RouteLocationRaw
  /** Extra route prefixes that also make this item active (NAT-2897). See
   *  `NatcaNavPage.match`; NatcaSidebar honours it so the rail's phone drawer
   *  lights the same item as the rail. */
  match?: string[]
  badge?: string | number
  section?: string // When set, renders as a section header
}

export interface NatcaNavSection {
  /** Section heading. Empty string renders the items with no heading (used by
   *  the shell when it flattens `navAreas` into the phone drawer). */
  title: string
  items: NatcaNavItem[]
}

/**
 * One page inside a navigation-rail area (NAT-2895 / mn R455). The same shape
 * as `NatcaNavItem` but `to` is required: a rail page is always a route.
 */
export interface NatcaNavPage {
  id: string
  label: string
  /** MDI icon name. Shown in the secondary panel and in the phone drawer. */
  icon?: string
  to: RouteLocationRaw
  /**
   * Extra route prefixes that also select this page, and so its area (NAT-2897).
   * For detail routes that do not sit under `to`: Member Finances at
   * `/admin/employer-data/members/finances` with
   * `match: ['/admin/employer-data/members/']` stays active on
   * `/admin/employer-data/members/42/finances`. Every `to` and every `match`
   * entry compete as one longest-prefix contest, so a longer `to` on another
   * page still beats a shorter `match`. Prefixes are path strings (no named
   * routes); a trailing `/` selects only routes beneath it.
   */
  match?: string[]
  badge?: string | number
}

/**
 * How the navigation rail behaves, chosen by the user from the sidebar control
 * at the bottom of the rail (0.4.0-beta.41): `expanded` keeps labels shown as
 * 232px of layout, `collapsed` stays 56px icons, `hover` widens over the page
 * on hover or focus.
 */
export type NatcaRailMode = 'expanded' | 'collapsed' | 'hover'

/**
 * One area in the navigation rail (NAT-2895 / mn R455). An area with ONE page
 * is a direct link and shows no secondary panel; an area with two or more
 * pages opens the 240px panel listing them. Which areas exist and what they
 * are called is app configuration — the shell never hard-codes an area.
 */
export interface NatcaNavArea {
  id: string
  label: string
  /** MDI icon name. Required: the collapsed rail is icons only. */
  icon: string
  pages: NatcaNavPage[]
  /** Draw a separator line above this area in the rail. */
  separatorBefore?: boolean
}

export interface NatcaApp {
  id: string
  name: string
  icon?: string
  url: string
  description?: string
  /** When true, the app is omitted from the switcher. Used for apps that exist
   *  in the canonical registry but aren't launched yet (e.g. DMS). */
  hidden?: boolean
}

/** A capability tile shown on the NatcaAuthLayout identity panel. */
export interface NatcaCapability {
  icon: string   // MDI icon name, e.g. 'mdi-lightning-bolt'
  title: string
  text: string
}

export interface NatcaAuthLayoutProps {
  /** App name shown as "NATCA {appName}" and in the switcher trigger. */
  appName: string
  /** This app's id, used to mark the current app in the switcher. */
  appId?: string
  tagline?: string
  logoSrc?: string
  /** Switcher list. Defaults to the built-in `natcaApps` registry (hidden apps filtered). */
  apps?: NatcaApp[]
  eyebrow?: string
  /** Sign-in card heading. Defaults to "Welcome back" (rendered uppercase). */
  heading?: string
  subheading?: string
  /** Identity-panel capability tiles. Omit to hide them. Split layout only. */
  capabilities?: NatcaCapability[]
  /**
   * `split` (default): identity panel left, sign-in card right.
   * `stacked`: a navy band carrying eyebrow/heading/subheading and the action,
   * then the default slot full width below it.
   */
  layout?: 'split' | 'stacked'
}

export interface NatcaUser {
  name: string
  initials: string
  email?: string
  avatarUrl?: string
  memberNumber?: string
  region?: string
  facility?: string
}

export interface NatcaBreadcrumb {
  label: string
  to?: RouteLocationRaw
}

export interface NatcaShellProps {
  appId: string
  appName: string
  tabs: NatcaTab[]
  /** Required when `authenticated` is true (default). Omit when unauthenticated. */
  user?: NatcaUser
  /** Defaults to `true`. When `false`, the profile dropdown is replaced with a sign-in icon button that emits `profile-action: 'signin'`. */
  authenticated?: boolean
  facility?: string
  sidebarSections?: NatcaNavSection[]
  /**
   * Navigation RAIL mode (0.4.0-beta.39, NAT-2895 / mn R455). Opt-in: when
   * set and non-empty the shell renders a 56px icon rail (hover/focus expands
   * it as an overlay; a Pin keeps it open at 232px) plus a 240px secondary
   * panel for the active area when that area has more than one page. Takes
   * precedence over `sidebarSections`. At the phone breakpoint the areas are
   * flattened into the standard drawer behind the breadcrumb-row hamburger.
   */
  navAreas?: NatcaNavArea[]
  /**
   * Rail mode only. Crumbs placed BEFORE the derived "Area / Page" trail when
   * the app passes no `breadcrumbs` for the route — e.g.
   * `[{ label: 'Home', to: '/' }, { label: 'Admin', to: '/admin' }]`. The Area
   * crumb is dropped for a single-page area. An explicit `breadcrumbs` prop
   * always wins, so detail pages (`/members/:id`) keep their own trail.
   */
  navRoot?: NatcaBreadcrumb[]
  /**
   * Rail mode only. The starting mode before the user has picked one from the
   * sidebar control: `true` = Expanded, `false` = Expand on hover. A function
   * receives the viewport width, so an app can start expanded on wide screens
   * only: `w => w >= 1280`. Default `false`. (Collapsed is only ever the
   * user's choice.)
   */
  railPinnedDefault?: boolean | ((viewportWidth: number) => boolean)
  /**
   * Rail mode only. localStorage key for the user's sidebar-control choice. Defaults to
   * `natca-rail-pinned:<appId>` so two apps on one origin do not share it.
   */
  railStorageKey?: string
  breadcrumbs?: NatcaBreadcrumb[]
  apps?: NatcaApp[]
  showSearch?: boolean
  showNotifications?: boolean
  showThemeToggle?: boolean
  notificationCount?: number
  /**
   * Profile dropdown entries, forwarded to NatcaTopBar. Omit for the default
   * menu (My Profile / Settings / Sign Out). See `NatcaProfileMenuItem`.
   */
  profileMenuItems?: NatcaProfileMenuItem[]
  /**
   * Renders a "Discord Support" action (and its modal) in the topbar, ahead of
   * anything in `#toolbar-actions`. See NatcaDiscordSupport.
   */
  discordSupport?: NatcaDiscordSupportProps
}

/**
 * NatcaDocumentViewer types — viewer takes URLs and metadata, emits events.
 * Zero DMS knowledge; consumers (like @natca-itc/dms-client) wrap this.
 */
export interface DocumentViewerMetadata {
  title?: string
  summary?: string
  period?: string
  version?: string
  lastUpdated?: string | Date | null
}

export interface DocumentViewerVersionRef {
  id: string
  label: string
  isCurrent?: boolean
  publishedAt?: string | null
}

export interface DocumentViewerChapterRef {
  id: string
  /** Index marker, e.g. "Article III" or "1.2". */
  index: string
  name: string
  /** Optional sub-sections rendered nested under the chapter. */
  sections?: Array<{ id: string; index: string; name?: string | null }>
}

/**
 * Re-export component-level types for convenience.
 * Canonical definitions live in each component file.
 */
export type { NatcaTabItem } from '../components/NatcaTabs.vue'
export type { MemberCardData } from '../components/NatcaMemberCard.vue'

/**
 * One entry in the topbar's profile dropdown (NAT-392).
 *
 * The shell owns the menu's chrome; the consuming app owns what is in it. When
 * an item is clicked the shell emits `profile-action` with this item's `id`,
 * so an app adds a menu entry without the shell knowing what it does.
 *
 * Leave `profileMenuItems` unset to keep the historical three-item default
 * (My Profile / Settings / Sign Out) — passing it is opt-in and additive.
 */
export interface NatcaProfileMenuItem {
  /** Emitted as the `profile-action` payload when this item is clicked. */
  id: string
  label: string
  /** Destructive treatment — red text. Used by Sign Out in the default menu. */
  danger?: boolean
  /** Draw a divider directly above this item. */
  dividerBefore?: boolean
}
