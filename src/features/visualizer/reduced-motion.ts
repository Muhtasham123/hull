import { useSettingsStore } from '@/stores/settings-store';

/** True when the student chose less motion, or left it to a system that asks for it. */
export function prefersReducedMotion(): boolean {
  const { motion } = useSettingsStore.getState();
  if (motion !== 'system') {
    return motion === 'reduced';
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
