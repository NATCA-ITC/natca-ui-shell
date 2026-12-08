import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'

/**
 * Navigation-rail state (NAT-2895 / mn R455).
 *
 * `pinned` — the user's choice, persisted in localStorage under `storageKey`.
 * Until the user has chosen, `defaultPinned` decides; a function form is
 * re-evaluated on resize so "pinned on wide screens only" works without the
 * app listening to anything. The first explicit toggle freezes the choice.
 *
 * `open` — hover/focus expansion of an UNPINNED rail. Transient, never stored.
 */
export function useNavRail(options: {
  storageKey: Ref<string>
  defaultPinned: Ref<boolean | ((viewportWidth: number) => boolean) | undefined>
}) {
  const stored = ref<boolean | null>(null)
  const viewportWidth = ref(typeof window === 'undefined' ? 1440 : window.innerWidth)
  const open = ref(false)

  function read() {
    if (typeof window === 'undefined') { stored.value = null; return }
    try {
      const raw = window.localStorage.getItem(options.storageKey.value)
      stored.value = raw === '1' ? true : raw === '0' ? false : null
    } catch { stored.value = null }
  }

  const pinned = computed<boolean>(() => {
    if (stored.value !== null) return stored.value
    const d = options.defaultPinned.value
    if (typeof d === 'function') return !!d(viewportWidth.value)
    return !!d
  })

  function setPinned(value: boolean) {
    stored.value = value
    try { window.localStorage.setItem(options.storageKey.value, value ? '1' : '0') } catch { /* private mode etc. */ }
    if (value) open.value = false
  }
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

  return { pinned, open, setPinned, togglePinned, viewportWidth }
}
