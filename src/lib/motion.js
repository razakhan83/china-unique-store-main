/**
 * For scripted scrolling. CSS cannot override an explicit behavior: 'smooth', so the
 * "reduce motion" setting has to be checked here.
 */
export function scrollBehavior() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
}
