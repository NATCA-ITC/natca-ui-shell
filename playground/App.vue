<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { NatcaShell, NatcaAppFooter, NatcaTopBarAction } from '@/index'
import type { NatcaTab, NatcaNavSection, NatcaBreadcrumb, NatcaApp, NatcaUser, NatcaProfileMenuItem } from '@/types'
import { railAreas, railRoot } from './railAreas'

const route = useRoute()

// ── Shared data ──

const user: NatcaUser = { name: 'Jason D.', initials: 'JD', memberNumber: '12345', facility: 'ZJX', region: 'NSO' }
const facility = 'ZJX'

const apps: NatcaApp[] = [
  { id: 'hub', name: 'Hub', url: '/admin', description: 'Admin Dashboard', icon: 'mdi-view-dashboard' },
  { id: 'bid', name: 'BID', url: '/member', description: 'Bid Management', icon: 'mdi-file-document' },
  { id: 'pay', name: 'PayChecker', url: '/minimal', description: 'Pay Verification', icon: 'mdi-currency-usd' },
  { id: 'dms', name: 'DMS', url: '#', description: 'Document Management', icon: 'mdi-folder' },
  { id: 'gats', name: 'GATS', url: '#', description: 'Grievance Archive', icon: 'mdi-shield' },
]

// ── Admin config (Hub — Variant 1: sidebar + breadcrumbs) ──

const adminTabs: NatcaTab[] = [
  { id: 'home', label: 'Dashboard', icon: 'mdi-view-dashboard', to: '/admin', collapseToIcon: true },
  { id: 'members', label: 'Members', icon: 'mdi-account-group', to: '/admin/members' },
  { id: 'facilities', label: 'Facilities', icon: 'mdi-office-building', to: '/admin/facilities' },
  { id: 'regions', label: 'Regions', icon: 'mdi-map', to: '/admin/regions', collapseToIcon: true },
  { id: 'reports', label: 'Reports', icon: 'mdi-chart-bar', to: '/admin/reports' },
  { id: 'email', label: 'Email', icon: 'mdi-email', to: '/admin/email' },
  { id: 'components', label: 'Components', icon: 'mdi-puzzle', to: '/admin/components' },
  { id: 'blocks', label: 'Block layout', icon: 'mdi-view-grid-plus', to: '/admin/blocks' },
  { id: 'design-standards', label: 'Design Standards', icon: 'mdi-palette', to: '/admin/design-standards' },
  { id: 'settings', label: 'Settings', icon: 'mdi-cog', to: '/admin/settings' },
]

const adminSidebar: NatcaNavSection[] = [
  {
    title: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: 'mdi-view-dashboard', to: '/admin' },
      { id: 'activity', label: 'Activity', icon: 'mdi-pulse', to: '/admin/activity' },
    ],
  },
  {
    title: 'Management',
    items: [
      { id: 'members', label: 'Members', icon: 'mdi-account-group', to: '/admin/members', badge: '2.4k' },
      { id: 'facilities', label: 'Facilities', icon: 'mdi-office-building', to: '/admin/facilities' },
      { id: 'regions', label: 'Regions', icon: 'mdi-map', to: '/admin/regions' },
    ],
  },
  {
    title: 'Tools',
    items: [
      { id: 'reports', label: 'Reports', icon: 'mdi-chart-bar', to: '/admin/reports' },
      { id: 'infrastructure', label: 'Infrastructure', icon: 'mdi-server', to: '/admin/infrastructure' },
      { id: 'config', label: 'Config', icon: 'mdi-cog', to: '/admin/config' },
      { id: 'components', label: 'Components', icon: 'mdi-puzzle', to: '/admin/components' },
      { id: 'blocks', label: 'Block layout', icon: 'mdi-view-grid-plus', to: '/admin/blocks' },
      { id: 'design-standards', label: 'Design Standards', icon: 'mdi-palette', to: '/admin/design-standards' },
      { id: 'auth-landing', label: 'Auth Landing (demo)', icon: 'mdi-login', to: '/auth' },
      { id: 'rail-demo', label: 'Nav rail (R455 demo)', icon: 'mdi-view-split-vertical', to: '/rail/review-queue' },
    ],
  },
]

// ── Member config (BID — Variant 2: tabs only, no sidebar) ──

const memberTabs: NatcaTab[] = [
  { id: 'home', label: 'My Facility', icon: 'mdi-office-building', to: '/member' },
  { id: 'lines', label: 'Lines', icon: 'mdi-format-list-bulleted', to: '/member/lines' },
  { id: 'leave', label: 'Leave', icon: 'mdi-calendar', to: '/member/leave' },
  { id: 'summary', label: 'Bid Summary', icon: 'mdi-clipboard-check', to: '/member/summary' },
  { id: 'schedule', label: 'Schedule', icon: 'mdi-clock-outline', to: '/member/schedule' },
  {
    id: 'area',
    label: 'Area',
    icon: 'mdi-map-marker',
    to: '/member/area',
    children: [
      { id: 'area-south', label: 'South', icon: 'mdi-compass', to: '/member/area/south' },
      { id: 'area-east', label: 'East', icon: 'mdi-compass', to: '/member/area/east' },
      { id: 'area-central', label: 'Central', icon: 'mdi-compass', to: '/member/area/central' },
      { id: 'area-western', label: 'Western', icon: 'mdi-compass', to: '/member/area/western' },
      { id: 'area-northwest', label: 'Northwest Mountain', icon: 'mdi-compass', to: '/member/area/northwest' },
    ],
  },
  { id: 'training', label: 'Training', icon: 'mdi-school', to: '/member/training' },
  { id: 'grievances', label: 'Grievances', icon: 'mdi-gavel', to: '/member/grievances' },
]

// ── Minimal config (PayChecker — Variant 3: minimal tabs, no sidebar) ──

const minimalTabs: NatcaTab[] = [
  { id: 'home', label: 'Home', icon: 'mdi-home', to: '/minimal' },
  { id: 'upload', label: 'Upload', icon: 'mdi-upload', to: '/minimal/upload' },
  { id: 'history', label: 'History', icon: 'mdi-history', to: '/minimal/history' },
]

// ── Derived props based on route ──

type ShellMode = 'admin' | 'member' | 'minimal' | 'rail'

const mode = computed<ShellMode>(() => {
  const path = route.path
  if (path.startsWith('/member')) return 'member'
  if (path.startsWith('/minimal')) return 'minimal'
  if (path.startsWith('/rail')) return 'rail'
  return 'admin'
})

// NAT-2895 / mn R455: the rail's starting mode is app config. ?pin=1 / ?pin=0
// (or ?pin=expanded|collapsed|hover) stores that choice as if the user had
// picked it from the sidebar control, so a deep link shows a known state;
// otherwise, with no stored choice, expanded on wide screens and expand-on-
// hover under 1280px (mn's 1024 concern).
const railPinnedDefault = computed(() => {
  const q = route.query.pin
  const mode = q === '1' ? 'expanded' : q === '0' ? 'hover' : q
  if (mode === 'expanded' || mode === 'collapsed' || mode === 'hover') {
    localStorage.setItem('natca-rail-pinned:mn', mode)
    return mode === 'expanded'
  }
  return (w: number) => w >= 1280
})

const bidProfileMenu: NatcaProfileMenuItem[] = [
  { id: 'profile', label: 'My Profile' },
  { id: 'signout', label: 'Sign Out', danger: true, dividerBefore: true },
]

const shellConfig = computed(() => {
  switch (mode.value) {
    case 'admin':
      return { appId: 'hub', appName: 'Hub', tabs: adminTabs, sidebarSections: adminSidebar }
    case 'member':
      // NAT-392 demo: BID has no Settings screen — its profile menu is two items.
      // Admin/minimal below deliberately omit `profileMenuItems` so the default
      // three-item menu stays exercised in the playground too.
      return { appId: 'bid', appName: 'BID', tabs: memberTabs, sidebarSections: undefined, profileMenuItems: bidProfileMenu }
    case 'minimal':
      return { appId: 'pay', appName: 'PayChecker', tabs: minimalTabs, sidebarSections: undefined }
    case 'rail':
      // Admin rail (R455). The member tabs stay, as they do in mn's admin; the
      // areas and root crumbs come from railAreas.ts.
      return { appId: 'mn', appName: 'MyNATCA', tabs: memberTabs, sidebarSections: undefined, navAreas: railAreas, navRoot: railRoot }
  }
})

// Append ?guest=1 to any URL to preview the unauthenticated topbar (sign-in icon button).
const isGuest = computed(() => route.query.guest !== undefined && route.query.guest !== 'false')

// Append ?overflow=1 to stress the topbar slot + breadcrumb row (NAT-1986).
// NatcaDiscordSupport: ?discord=1 adds it; ?discord=unlinked|noposition|down|fail picks the
// answer the fake backend gives, so each of the modal's outcomes can be seen.
const discordMode = computed(() => {
  const q = route.query.discord
  return typeof q === 'string' && q !== 'false' ? q : null
})
const discordSupport = computed(() => discordMode.value === null ? undefined : {
  channel: 'bid-support',
  inviteUrl: typeof route.query.invite === 'string' ? route.query.invite : undefined,
  restriction: 'The channel is restricted to FacReps, VPs, and members helping to run bidding for your local.',
  requestAccess: async () => {
    await new Promise((r) => setTimeout(r, 400))
    if (discordMode.value === 'noposition') throw Object.assign(new Error('forbidden'), { status: 403 })
    if (discordMode.value === 'fail') throw new Error('boom')
    if (discordMode.value === 'down') return { linked: false, granted: false }
    return { linked: discordMode.value !== 'unlinked', granted: true }
  },
})
const isOverflow = computed(() => route.query.overflow !== undefined && route.query.overflow !== 'false')

// Append ?lean=1 to drop the shell's search + notifications controls, which
// leaves the slot room on a 320px phone (the unsqueezed badge fixture, beta.34).
const isLean = computed(() => route.query.lean !== undefined && route.query.lean !== 'false')

// Append ?badge=<n> to add BID's notification bell as the LAST slot item: a
// v-btn icon wrapping a v-badge with offset-x="-3", which overhangs the slot
// region's right edge (NAT-1986 follow-up, beta.34). n > 99 renders "99+".
const badgeContent = computed(() => {
  const raw = route.query.badge
  if (raw === undefined || raw === 'false') return undefined
  const n = Number(raw)
  return Number.isFinite(n) && n > 99 ? '99+' : String(raw || '1')
})

// MN2-1181: ?notabs=1 and ?noapps=1 give the stripped, member-only shell.
const isNoTabs = computed(() => route.query.notabs !== undefined)
const isNoApps = computed(() => route.query.noapps !== undefined)

// Standalone routes (e.g. the pre-login NatcaAuthLayout) render full-page, no shell.
const isStandalone = computed(() => route.meta.standalone === true)

function onProfileAction(action: string) {
  // eslint-disable-next-line no-console
  console.log('[playground] profile-action:', action)
}

const breadcrumbs = computed<NatcaBreadcrumb[] | undefined>(() => {
  const meta = route.meta as { breadcrumbs?: NatcaBreadcrumb[] }
  if (!meta.breadcrumbs || meta.breadcrumbs.length === 0) return undefined

  // Replace :id tokens with actual param values
  return meta.breadcrumbs.map((bc) => {
    if (bc.label.startsWith(':')) {
      const paramName = bc.label.slice(1)
      const paramVal = route.params[paramName] as string | undefined
      return { ...bc, label: paramVal?.toUpperCase() ?? bc.label }
    }
    return bc
  })
})
</script>

<template>
  <!-- Standalone (no shell): pre-login landing, full-page -->
  <router-view v-if="isStandalone" />

  <NatcaShell
    v-else
    :app-id="shellConfig.appId"
    :app-name="shellConfig.appName"
    :tabs="isNoTabs ? [] : shellConfig.tabs"
    :authenticated="!isGuest"
    :user="isGuest ? undefined : user"
    :facility="facility"
    :sidebar-sections="shellConfig.sidebarSections"
    :nav-areas="shellConfig.navAreas"
    :nav-root="shellConfig.navRoot"
    :rail-pinned-default="railPinnedDefault"
    :breadcrumbs="breadcrumbs"
    :apps="isNoApps ? [] : apps"
    :profile-menu-items="shellConfig.profileMenuItems"
    :show-search="!isLean"
    :show-notifications="!isLean"
    :notification-count="3"
    :discord-support="discordSupport"
    @profile-action="onProfileAction"
    @theme-change="pref => localStorage.setItem('natca-theme', pref)"
  >
    <!-- NAT-1986: BID ships two pills here. The member variant mirrors that
         with NatcaTopBarAction; append ?overflow=1 to any route to add a
         deliberately oversized, non-collapsing control and prove the shell's
         own theme toggle + avatar stay on-screen anyway. -->
    <template v-if="mode === 'member' || isOverflow || badgeContent" #toolbar-actions>
      <template v-if="mode === 'member' || isOverflow">
        <NatcaTopBarAction icon="mdi-help-circle-outline" label="Support" />
        <NatcaTopBarAction icon="mdi-open-in-new" label="Go to BID v5" href="#" variant="warning" />
      </template>
      <button v-if="isOverflow" type="button" class="playground-oversized">
        A deliberately oversized app control that never collapses on phones
      </button>
      <!-- Copied from BID's NotificationDrawer.vue trigger: the badge hangs
           past the v-btn's right edge, i.e. past the slot region's edge. -->
      <span v-if="badgeContent" class="playground-bell-wrap">
        <v-btn icon variant="text" size="default" density="default" class="playground-bell" aria-label="Notifications">
          <v-badge :content="badgeContent" color="error" offset-x="-3" offset-y="3">
            <v-icon size="22">mdi-bell</v-icon>
          </v-badge>
        </v-btn>
      </span>
    </template>

    <template v-if="isOverflow" #breadcrumb-right>
      <span class="playground-crumb-pill">Bidding open · 08:00–16:00</span>
      <span class="playground-crumb-pill">Live updates</span>
    </template>

    <router-view />

    <!-- NAT-1082: the shell pins this block. No wrapper, no min-height:100%,
         no margin-top:auto in app CSS. The notice sits INSIDE the slot above
         NatcaAppFooter, so the two travel together instead of the notice
         stranding at the end of short page content — the shape BID needs. -->
    <template #footer>
      <div class="playground-notice">A new version is available — reload to update.</div>
      <NatcaAppFooter>
        NATCA UI Shell · playground · {{ shellConfig.appName }}
        <template #right><a href="#">Legacy app</a></template>
      </NatcaAppFooter>
    </template>
  </NatcaShell>
</template>

<style>
/* Reset for playground */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body, #app {
  height: 100%;
  width: 100%;
  background: var(--color-shell-base, #0a0f1a);
  color: var(--color-text-primary);
  overflow-x: hidden;
}

/* Override shell margin for full-viewport playground */
.natca-shell {
  margin: 0 !important;
  border-radius: 0 !important;
  border: none !important;
  width: 100% !important;
  height: calc(100vh - 52px) !important;
}

/* NAT-1986 stress content — deliberately hostile: wide, labelled, no phone form. */
.playground-oversized { flex-shrink: 0; height: 32px; padding: 0 14px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.3); background: rgba(255,255,255,0.1); color: #FFFFFF; font-size: 12px; font-weight: 600; white-space: nowrap; cursor: pointer; }
.playground-bell-wrap { display: inline-flex; align-items: center; }
/* BID .notification-bell-btn (scoped there, so it out-ranks Vuetify's icon-button size). */
.playground-bell-wrap .playground-bell.v-btn { width: 36px; height: 36px; color: #FFFFFF; }
.playground-crumb-pill { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; margin-left: 6px; border-radius: 999px; background: var(--overlay-active); color: var(--color-text-primary); font-size: 11px; font-weight: 600; }
.playground-notice { background: var(--overlay-active); color: var(--color-text-primary); font-size: 11.5px; padding: 6px 16px; text-align: center; }
</style>
