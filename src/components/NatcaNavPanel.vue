<script setup lang="ts">
/**
 * NatcaNavPanel — the SECONDARY panel of the shell's rail mode
 * (0.4.0-beta.39, NAT-2895 / mn R455). 240px, the width the docked sidebar
 * has always had. NatcaShell renders it only when the active area has more
 * than one page; a single-page area shows no panel at all.
 */
import type { NatcaNavArea } from '../types'

defineProps<{
  area: NatcaNavArea
  /** Id of the active page within `area` (longest route-prefix match). */
  activePageId?: string
}>()
</script>

<template>
  <nav class="natca-shell-panel" :aria-label="`${area.label} pages`">
    <div class="natca-shell-panel-head">
      <span class="natca-shell-nav-icon natca-shell-panel-icon"><v-icon :icon="area.icon" size="18" /></span>
      <span class="natca-shell-panel-title">{{ area.label }}</span>
    </div>
    <div class="natca-shell-panel-list">
      <router-link
        v-for="page in area.pages"
        :key="page.id"
        :to="page.to"
        class="natca-shell-nav-link"
        :class="{ 'natca-shell-active': page.id === activePageId }"
        :aria-current="page.id === activePageId ? 'page' : undefined"
      >
        <span class="natca-shell-nav-icon">
          <v-icon v-if="page.icon" :icon="page.icon" size="18" />
        </span>
        <span class="natca-shell-nav-label">{{ page.label }}</span>
        <span v-if="page.badge != null" class="natca-shell-nav-badge">{{ page.badge }}</span>
      </router-link>
    </div>
  </nav>
</template>
