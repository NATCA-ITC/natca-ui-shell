<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useTheme } from 'vuetify'
import { useShellState } from '../composables/useShellState'
import { useNatcaTheme } from '../composables/useNatcaTheme'
import { usePhoneBreakpoint } from '../composables/usePhoneBreakpoint'
import { useNavRail } from '../composables/useNavRail'
import { findActiveNavPage, navAreaBreadcrumbs, navAreasToSections } from '../lib/navAreas'
import type { NatcaShellProps } from '../types'
import { natcaApps } from '../data/natcaApps'
import NatcaTopBar from './NatcaTopBar.vue'
import NatcaTabNav from './NatcaTabNav.vue'
import NatcaBreadcrumbRow from './NatcaBreadcrumbRow.vue'
import NatcaSidebar from './NatcaSidebar.vue'
import NatcaNavRail from './NatcaNavRail.vue'
import NatcaNavPanel from './NatcaNavPanel.vue'
import NatcaSearchDrawer from './NatcaSearchDrawer.vue'
import NatcaAppSwitcher from './NatcaAppSwitcher.vue'
import NatcaDiscordSupport from './NatcaDiscordSupport.vue'

const props = withDefaults(defineProps<NatcaShellProps>(), {
  authenticated: true,
  showSearch: true,
  showNotifications: false,
  showThemeToggle: true,
  notificationCount: 0,
  // Consuming apps that omit `apps` get the canonical NATCA registry for free.
  apps: () => natcaApps,
})

const emit = defineEmits<{
  search: [query: string]
  'app-select': [app: any]
  'profile-action': [action: string]
  'theme-change': [preference: string]
}>()

defineSlots<{
  default: () => any
  /**
   * Bottom block. Rendered as the last child of the scrolling content area
   * with `margin-top: auto`, so it sits at the bottom of the viewport on short
   * pages and scrolls away naturally on long ones. Apps must NOT hand-roll
   * this with a `min-height: 100%` wrapper — that fights the shell (NAT-1082).
   *
   * Positioning only: the shell adds no chrome, so anything you put above the
   * footer (a release banner, an offline notice) travels with it instead of
   * stranding at the end of short page content. For the standard NATCA footer
   * bar, put `<NatcaAppFooter>` in here.
   */
  footer?: () => any
  'breadcrumb-right'?: () => any
  'sidebar-footer'?: () => any
  'search-recent'?: () => any
  'search-quick-links'?: () => any
  'toolbar-actions'?: () => any
}>()

const { state, closeSearch, closeAppSwitcher, closeMobileDrawer } = useShellState()

// NAT-2882: at ≤768px the sidebar is a drawer bound to state.mobileDrawerOpen.
// It closes on navigation, Escape, backdrop click, and when the viewport
// grows back past the breakpoint (so a desktop user never inherits a stale
// open-drawer flag). Desktop collapse is suppressed while in phone mode.
const isPhone = usePhoneBreakpoint()
const route = useRoute()
const drawerOpen = computed(() => isPhone.value && state.mobileDrawerOpen)
watch(() => route.fullPath, () => closeMobileDrawer())
watch(isPhone, (phone) => { if (!phone) closeMobileDrawer() })
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && drawerOpen.value) closeMobileDrawer()
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

const vuetifyTheme = useTheme()
const { resolved: resolvedTheme } = useNatcaTheme()

// Sync resolved NATCA theme → Vuetify active theme
// 'light' → 'natcaLight', 'dark' → 'natcaDark', 'glass' → 'natcaGlass', etc.
watch(
  resolvedTheme,
  (theme) => {
    vuetifyTheme.change(`natca${theme.charAt(0).toUpperCase()}${theme.slice(1)}`)
  },
  { immediate: true }
)

// NAT-2895 / mn R455: RAIL mode. `navAreas` wins over `sidebarSections`.
const railMode = computed(() => !!props.navAreas && props.navAreas.length > 0)
if (import.meta.env.DEV) {
  watch([() => props.navAreas, () => props.sidebarSections], ([areas, sections]) => {
    if (areas?.length && sections?.length) {
      console.warn('[NatcaShell] both `navAreas` and `sidebarSections` are set; `navAreas` (rail mode) is used and `sidebarSections` is ignored.')
    }
  }, { immediate: true })
}
const navMatch = computed(() => railMode.value ? findActiveNavPage(props.navAreas!, route.path) : undefined)
const activeArea = computed(() => navMatch.value?.area)
const showPanel = computed(() => railMode.value && !!activeArea.value && activeArea.value.pages.length > 1)
const rail = useNavRail({
  storageKey: computed(() => props.railStorageKey ?? `natca-rail-pinned:${props.appId}`),
  defaultPinned: computed(() => props.railPinnedDefault),
})
// On phones the areas flatten into the ordinary drawer (NAT-2882), so a rail
// app gets the same hamburger + scrim behaviour as a sidebar app.
const railDrawerSections = computed(() => railMode.value ? navAreasToSections(props.navAreas!) : [])

// Sidebar (docked or drawer) exists when the app gave sections, or in rail
// mode on a phone. On desktop in rail mode the hamburger goes away: the
// sidebar control at the bottom of the rail replaces it.
const hasSidebar = computed(() => !railMode.value && !!props.sidebarSections && props.sidebarSections.length > 0)
const hasDrawerNav = computed(() => hasSidebar.value || (railMode.value && isPhone.value))
const hasAnyNav = computed(() => hasSidebar.value || railMode.value)

// Rail mode derives "root / Area / Page" when the app passes no crumbs for the
// route; an explicit `breadcrumbs` prop always wins.
const effectiveBreadcrumbs = computed(() => {
  if (props.breadcrumbs && props.breadcrumbs.length > 0) return props.breadcrumbs
  if (railMode.value) return navAreaBreadcrumbs(props.navAreas!, route.path, props.navRoot ?? [])
  return []
})
const hasBreadcrumbs = computed(() => effectiveBreadcrumbs.value.length > 0)

// Apps shown in the switcher — drop any flagged `hidden` (e.g. DMS pre-launch).
const visibleApps = computed(() => (props.apps ?? []).filter((app) => !app.hidden))

// Apply Vuetify theme class to shell root so --v-theme-* CSS variables propagate
// to all Vuetify components inside the shell (same role as <v-app> but without
// its layout/background interference).
const vuetifyThemeClass = computed(() => vuetifyTheme.name.value ? `v-theme--${vuetifyTheme.name.value}` : '')

const shellClasses = computed(() => ({
  'natca-shell': true,
  [vuetifyThemeClass.value]: true,
  'natca-shell-collapsed': hasSidebar.value && state.sidebarCollapsed && !isPhone.value,
  'natca-shell-drawer-open': hasDrawerNav.value && drawerOpen.value,
  'natca-shell-no-sidebar': !hasAnyNav.value,
  'natca-shell-rail-mode': railMode.value && !isPhone.value,
  'natca-shell-rail-pinned': railMode.value && !isPhone.value && rail.pinned.value,
  'natca-shell-rail-open': railMode.value && !isPhone.value && rail.open.value && rail.mode.value === 'hover',
  'natca-shell-rail-collapsed': railMode.value && !isPhone.value && rail.mode.value === 'collapsed',
  'natca-shell-no-breadcrumb': !hasBreadcrumbs.value,
}))

// Sync search drawer state with composable
const searchOpen = computed({
  get: () => state.searchOpen,
  set: (val: boolean) => {
    if (!val) closeSearch()
  },
})

function handleSearch(query: string) {
  emit('search', query)
}

function handleAppSelect(app: any) {
  closeAppSwitcher()
  emit('app-select', app)
}

// Close app switcher on click outside
function handleShellClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (state.appSwitcherOpen && !target.closest('.natca-shell-app-chip') && !target.closest('.natca-shell-app-switcher')) {
    closeAppSwitcher()
  }
}
</script>

<template>
  <div
    :class="shellClasses"
    :data-theme="resolvedTheme"
    @click="handleShellClick"
  >
    <NatcaTopBar
      :app-name="appName"
      :facility="facility"
      :user="user"
      :authenticated="authenticated"
      :show-search="showSearch"
      :show-notifications="showNotifications"
      :show-theme-toggle="showThemeToggle"
      :notification-count="notificationCount"
      :apps="apps"
      :profile-menu-items="profileMenuItems"
      @profile-action="(action: string) => emit('profile-action', action)"
      @theme-change="(pref: string) => emit('theme-change', pref)"
    >
      <template v-if="discordSupport || $slots['toolbar-actions']" #toolbar-actions>
        <NatcaDiscordSupport v-if="discordSupport" v-bind="discordSupport" />
        <slot name="toolbar-actions" />
      </template>
    </NatcaTopBar>

    <!-- Everything below topbar wrapped for search overlay positioning -->
    <div class="natca-shell-below-topbar">
      <NatcaTabNav :tabs="tabs" />

      <!-- NAT-1126: the row is ALWAYS rendered, never v-if'd. It owns the
           #page-breadcrumb-extras teleport target, and a Teleport whose target
           unmounts throws on a null parentNode — which aborts the patch and
           leaves router-view frozen while sibling branches keep rendering. A
           stable target is the only way apps can teleport into shell chrome
           safely. With no crumbs the row goes bare and collapses to nothing
           unless something has actually teleported in. -->
      <NatcaBreadcrumbRow
        :breadcrumbs="effectiveBreadcrumbs"
        :has-sidebar="hasDrawerNav"
      >
        <template #right>
          <slot name="breadcrumb-right" />
        </template>
      </NatcaBreadcrumbRow>

      <!-- NAT-2882: phone-only scrim behind the sidebar drawer. -->
      <div
        v-if="hasDrawerNav && drawerOpen"
        class="natca-shell-drawer-backdrop"
        aria-hidden="true"
        @click="closeMobileDrawer"
      />

      <div class="natca-shell-body">
        <!-- NAT-2895: rail mode on desktop — icon rail + optional secondary panel. -->
        <template v-if="railMode && !isPhone">
          <NatcaNavRail
            :areas="navAreas!"
            :active-area-id="activeArea?.id"
            :mode="rail.mode.value"
            :open="rail.open.value"
            @update:open="(v: boolean) => (rail.open.value = v)"
            @update:mode="rail.setMode"
          />
          <NatcaNavPanel
            v-if="showPanel"
            :area="activeArea!"
            :active-page-id="navMatch?.page.id"
          />
        </template>
        <!-- Sidebar apps, and rail apps on phones (areas flattened into the drawer). -->
        <NatcaSidebar
          v-else-if="hasDrawerNav"
          :sections="hasSidebar ? sidebarSections! : railDrawerSections"
          :drawer="drawerOpen"
        >
          <template #footer>
            <slot name="sidebar-footer" />
          </template>
        </NatcaSidebar>

        <main class="natca-shell-content">
          <slot />
          <!-- NAT-1082: shell-owned bottom block. POSITIONING ONLY — no
               border, no background, no padding, no type styles. Apps put
               arbitrary content here (a release banner glued above the footer,
               for instance) and reach for NatcaAppFooter when they want the
               standard footer chrome. Rendered as a SIBLING of the default
               slot, never a wrapper around it, so it can't become the
               containing block for an app's position:sticky elements. -->
          <div v-if="$slots.footer" class="natca-shell-foot">
            <slot name="footer" />
          </div>
        </main>
      </div>

      <NatcaSearchDrawer
        v-model="searchOpen"
        @search="handleSearch"
      >
        <template #recent>
          <slot name="search-recent" />
        </template>
        <template #quick-links>
          <slot name="search-quick-links" />
        </template>
      </NatcaSearchDrawer>
    </div>

    <NatcaAppSwitcher
      v-if="state.appSwitcherOpen && visibleApps.length"
      :apps="visibleApps"
      :current-app-id="appId"
      @select="handleAppSelect"
    />
  </div>
</template>

<style scoped>
.natca-shell {
  position: relative;
}
</style>
