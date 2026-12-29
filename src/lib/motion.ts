export function prefersReducedMotion(inAppReducedMotion: boolean): boolean {
  if (inAppReducedMotion) return true
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
