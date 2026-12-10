import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import type { NatcaRailMode } from '../types'

const MODES: readonly NatcaRailMode[] = ['expanded', 'collapsed', 'hover']

/**
 * Navigation-rail state (NAT-2895 / mn R455; sidebar control in 0.4.0-beta.41).
 *
 * `mode` — the user's choice from the rail's sidebar control, persisted in
 * localStorage under `storageKey`:
 *   - `expanded`  232px of layout, labels always shown
 *   - `collapsed` 56px, icons only, never widens
 *   - `hover`     56px, widens over the page on hover or keyboard focus
 * Until the user has chosen, `defaultPinned` decides between `expanded` and
 * `hover`; a function form is re-evaluated on resize so "expanded on wide
 * screens only" works without the app listening to anything.
 *
 * `pinned` is `mode === 'expanded'`, kept for callers written against beta.39.
 * Values stored by beta.39/40 ('1' / '0') are still read.
 *
 * `open` — hover/focus expansion in `hover` mode. Transient, never stored.
 */
export function useNavRail(options: {
  storageKey: Ref<string>
  defaultPinned: Ref<boolean | ((viewportWidth: number) => boolean) | undefined>
}) {
  const stored = ref<NatcaRailMode | null>(null)
  const viewportWidth = ref(typeof window === 'undefined' ? 1440 : window.innerWidth)
  const open = ref(false)

  function read() {
    if (typeof window === 'undefined') { stored.value = null; return }
    try {
      const raw = window.localStorage.getItem(options.storageKey.value)
      stored.value = raw === '1' ? 'expanded'
        : raw === '0' ? 'hover'
        : (MODES as readonly string[]).includes(raw ?? '') ? raw as NatcaRailMode
        : null
    } catch { stored.value = null }
  }

  const mode = computed<NatcaRailMode>(() => {
    if (stored.value !== null) return stored.value
    const d = options.defaultPinned.value
    const pin = typeof d === 'function' ? !!d(viewportWidth.value) : !!d
    return pin ? 'expanded' : 'hover'
  })
  const pinned = computed(() => mode.value === 'expanded')

  function setMode(value: NatcaRailMode) {
    stored.value = value
    try { window.localStorage.setItem(options.storageKey.value, value) } catch { /* private mode etc. */ }
    open.value = false
  }
  function setPinned(value: boolean) { setMode(value ? 'expanded' : 'hover') }
  function togglePinned() { setPinned(!pinned.value) }

  let raf = 0
  function onResize() {
    if (raf) return
    raf = window.requestAnimationFrame(() => { raf = 0; viewportWidth.value = window.innerWidth })
  }

  onMounted(() => { read(); window.addEventListener('resize', onResize) })
  onBeforeUnmount(() => { window.removeEventListener('resize', onResize); if (raf) window.cancelAnimationFrame(raf) })
  watch(options.storageKey, read)
  if (typeof window !== 'undefined') read()

  return { mode, pinned, open, setMode, setPinned, togglePinned, viewportWidth }
}
