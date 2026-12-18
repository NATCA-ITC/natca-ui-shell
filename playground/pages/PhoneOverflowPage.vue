<script setup lang="ts">
/** MN2-1187 fixture: more pills and card tabs than a phone can hold on one row. */
import { ref } from 'vue'
import NatcaCard from '../../src/components/NatcaCard.vue'
import NatcaPillNav from '../../src/components/NatcaPillNav.vue'
import NatcaTabbedCard from '../../src/components/NatcaTabbedCard.vue'

const pill = ref('all')
const pills = ['All', 'Response window', 'Window closed', 'Ready for NEB', 'With NEB', 'Mine']
  .map((label) => ({ value: label.toLowerCase(), label }))
const tab = ref('case')
const tabs = ['Case', 'Research', 'Assignee', 'Status', 'Documents', 'Timeline']
  .map((label) => ({ id: label.toLowerCase(), label, icon: 'mdi-folder-outline' }))
const shortTab = ref('one')
const shortTabs = [{ id: 'one', label: 'One' }, { id: 'two', label: 'Two' }]
</script>

<template>
  <div class="natca-page">
    <NatcaCard no-body-padding>
      <div style="display: flex; flex-wrap: wrap; gap: 12px; padding: 12px;" data-test="toolbar">
        <NatcaPillNav v-model="pill" :items="pills" />
      </div>
    </NatcaCard>
    <div style="max-width: 420px; margin-top: 16px;" data-test="narrow">
      <NatcaPillNav v-model="pill" :items="pills" />
    </div>
    <div style="margin-top: 16px;" data-test="long-card">
      <NatcaTabbedCard v-model="tab" :tabs="tabs" :min-height="120">
        <template v-for="t in tabs" :key="t.id" #[`panel-${t.id}`]>{{ t.label }} panel</template>
      </NatcaTabbedCard>
    </div>
    <div style="margin-top: 16px;" data-test="short-card">
      <NatcaTabbedCard v-model="shortTab" :tabs="shortTabs" :min-height="80" />
    </div>
  </div>
</template>
