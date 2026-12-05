/**
 * usePhoneBreakpoint — reactive `true` while the viewport is at or below the
 * shell's ONE phone breakpoint (NAT-1986), via matchMedia. SSR-safe (false).
 *
 * Shared by NatcaShell (drawer vs collapse semantics) and NatcaBreadcrumbRow
 * (what the hamburger does) so the two can never disagree about which mode
 * the sidebar is in. Apps may use it too; it is exported.
 */
import { onBeforeUnmount, ref, type Ref } from 'vue'
import { NATCA_PHONE_MEDIA_QUERY } from '../lib/breakpoints'

export function usePhoneBreakpoint(): Ref<boolean> {
  const isPhone = ref(false)
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return isPhone
  const mql = window.matchMedia(NATCA_PHONE_MEDIA_QUERY)
  isPhone.value = mql.matches
  const onChange = (e: MediaQueryListEvent) => { isPhone.value = e.matches }
  mql.addEventListener('change', onChange)
  onBeforeUnmount(() => mql.removeEventListener('change', onChange))
  return isPhone
}
