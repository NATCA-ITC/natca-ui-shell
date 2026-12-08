<script setup lang="ts">
/**
 * NatcaNavRail — the PRIMARY icon rail of the shell's rail mode
 * (0.4.0-beta.39, NAT-2895 / mn R455). Rendered by NatcaShell; apps pass
 * `navAreas` to the shell rather than mounting this directly.
 *
 * 56px of layout, icons only. Hover or keyboard focus widens it to 232px as
 * an overlay (shadow, nothing reflows). The Pin at the bottom makes the 232px
 * part of the layout and keeps it open. Picking an area navigates to its first
 * page and closes an unpinned rail, so the page is not left covered.
 */
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { NatcaNavArea } from '../types'

const props = defineProps<{
  areas: NatcaNavArea[]
  /** Id of the active area (NatcaShell derives it by longest route-prefix match). */
  activeAreaId?: string
  pinned: boolean
  /** Hover/focus expansion of an unpinned rail. Owned by NatcaShell. */
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'toggle-pin': []
}>()

const router = useRouter()
const root = ref<HTMLElement | null>(null)

const expanded = computed(() => props.pinned || props.open)

function pick(area: NatcaNavArea, e: MouseEvent | KeyboardEvent) {
  const first = area.pages[0]
  if (first) void router.push(first.to)
  if (!props.pinned) {
    emit('update:open', false)
    ;(e.currentTarget as HTMLElement | null)?.blur()
  }
}

function onFocusOut(e: FocusEvent) {
  const next = e.relatedTarget as Node | null
  if (!root.value || !next || !root.value.contains(next)) emit('update:open', false)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open && !props.pinned) {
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
      :class="{ 'natca-shell-rail--expanded': expanded, 'natca-shell-rail--overlay': open && !pinned }"
      aria-label="Admin areas"
      @mouseenter="emit('update:open', true)"
      @mouseleave="emit('update:open', false)"
      @focusin="emit('update:open', true)"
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
        <button
          type="button"
          class="natca-shell-rail-item natca-shell-rail-pin"
          :class="{ 'natca-shell-rail-pin--on': pinned }"
          :aria-pressed="pinned ? 'true' : 'false'"
          :aria-label="pinned ? 'Unpin sidebar' : 'Pin sidebar'"
          :title="pinned ? 'Unpin: collapse to icons' : 'Pin: keep labels open'"
          @click="emit('toggle-pin')"
        >
          <span class="natca-shell-nav-icon"><v-icon :icon="pinned ? 'mdi-pin' : 'mdi-pin-outline'" size="18" /></span>
          <span class="natca-shell-rail-label">{{ pinned ? 'Pinned open' : 'Pin sidebar' }}</span>
        </button>
      </div>
    </nav>
  </div>
</template>
