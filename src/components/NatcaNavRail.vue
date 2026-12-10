<script setup lang="ts">
/**
 * NatcaNavRail — the PRIMARY icon rail of the shell's rail mode
 * (0.4.0-beta.39, NAT-2895 / mn R455). Rendered by NatcaShell; apps pass
 * `navAreas` to the shell rather than mounting this directly.
 *
 * 56px of layout, icons only. The sidebar control at the bottom (0.4.0-beta.41)
 * picks one of three modes, the way Supabase's dashboard does:
 *   Expanded        232px of layout, labels shown
 *   Collapsed       56px icons, never widens
 *   Expand on hover 56px, widens to 232px OVER the page on hover / focus
 * Picking an area navigates to its first page and closes a hover-expanded
 * rail, so the page is not left covered.
 */
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { NatcaNavArea, NatcaRailMode } from '../types'

const props = defineProps<{
  areas: NatcaNavArea[]
  /** Id of the active area (NatcaShell derives it by longest route-prefix match). */
  activeAreaId?: string
  /** Three-way sidebar mode. When absent, derived from `pinned` (beta.39 API). */
  mode?: NatcaRailMode
  /** beta.39 API: true = expanded, false = expand on hover. Ignored when `mode` is set. */
  pinned?: boolean
  /** Hover/focus expansion in `hover` mode. Owned by NatcaShell. */
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:mode': [value: NatcaRailMode]
  /** beta.39 API: emitted when the choice moves into or out of `expanded`. */
  'toggle-pin': []
}>()

const router = useRouter()
const root = ref<HTMLElement | null>(null)
const menuOpen = ref(false)

const current = computed<NatcaRailMode>(() => props.mode ?? (props.pinned ? 'expanded' : 'hover'))
const hoverMode = computed(() => current.value === 'hover')
const expanded = computed(() => current.value === 'expanded' || (hoverMode.value && props.open))

const options: { value: NatcaRailMode; label: string }[] = [
  { value: 'expanded', label: 'Expanded' },
  { value: 'collapsed', label: 'Collapsed' },
  { value: 'hover', label: 'Expand on hover' },
]

function setOpen(v: boolean) {
  if (v && (!hoverMode.value || menuOpen.value)) return
  emit('update:open', v)
}

function choose(value: NatcaRailMode) {
  menuOpen.value = false
  if (value === current.value) return
  const wasExpanded = current.value === 'expanded'
  emit('update:mode', value)
  if (wasExpanded !== (value === 'expanded')) emit('toggle-pin')
  emit('update:open', false)
}

function pick(area: NatcaNavArea, e: MouseEvent | KeyboardEvent) {
  const first = area.pages[0]
  if (first) void router.push(first.to)
  if (current.value !== 'expanded') {
    emit('update:open', false)
    ;(e.currentTarget as HTMLElement | null)?.blur()
  }
}

function onFocusOut(e: FocusEvent) {
  const next = e.relatedTarget as Node | null
  if (!root.value || !next || !root.value.contains(next)) emit('update:open', false)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open && hoverMode.value) {
    emit('update:open', false)
    ;(document.activeElement as HTMLElement | null)?.blur()
  }
}
</script>

<template>
  <div class="natca-shell-rail-slot">
    <nav
      ref="root"
      class="natca-shell-rail"
      :class="{ 'natca-shell-rail--expanded': expanded, 'natca-shell-rail--overlay': open && hoverMode }"
      aria-label="Admin areas"
      @mouseenter="setOpen(true)"
      @mouseleave="setOpen(false)"
      @focusin="setOpen(true)"
      @focusout="onFocusOut"
      @keydown="onKeydown"
    >
      <div class="natca-shell-rail-list">
        <template v-for="area in areas" :key="area.id">
          <div v-if="area.separatorBefore" class="natca-shell-rail-sep" role="separator" />
          <button
            type="button"
            class="natca-shell-rail-item"
            :class="{ 'natca-shell-active': area.id === activeAreaId }"
            :aria-label="area.label"
            :title="expanded ? undefined : area.label"
            :aria-current="area.id === activeAreaId ? 'true' : undefined"
            @click="pick(area, $event)"
          >
            <span class="natca-shell-nav-icon"><v-icon :icon="area.icon" size="18" /></span>
            <span class="natca-shell-rail-label">{{ area.label }}</span>
            <span v-if="area.pages.length > 1" class="natca-shell-rail-count" aria-hidden="true">{{ area.pages.length }}</span>
          </button>
        </template>
      </div>

      <div class="natca-shell-rail-foot">
        <v-menu v-model="menuOpen" location="end bottom" :offset="8">
          <template #activator="{ props: activator }">
            <button
              v-bind="activator"
              type="button"
              class="natca-shell-rail-control"
              aria-label="Sidebar control"
            >
              <v-icon icon="mdi-dock-left" size="18" />
            </button>
          </template>
          <div class="natca-shell-rail-menu" role="menu" aria-label="Sidebar control">
            <div class="natca-shell-rail-menu-title">Sidebar control</div>
            <button
              v-for="o in options"
              :key="o.value"
              type="button"
              role="menuitemradio"
              class="natca-shell-rail-menu-item"
              :aria-checked="o.value === current ? 'true' : 'false'"
              @click="choose(o.value)"
            >
              <span class="natca-shell-rail-menu-dot" aria-hidden="true" />
              {{ o.label }}
            </button>
          </div>
        </v-menu>
      </div>
    </nav>
  </div>
</template>
