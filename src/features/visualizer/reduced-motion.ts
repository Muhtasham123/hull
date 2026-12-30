/** True when the system asks for less motion. Phase 4 adds the student's own choice. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
