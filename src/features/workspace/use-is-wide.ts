import { useSyncExternalStore } from 'react';

/** Tailwind's `lg`, where the parts of the workspace stand side by side. */
const WIDE_WINDOW = '(min-width: 64rem)';

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(WIDE_WINDOW);
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
}

function readIsWide(): boolean {
  return window.matchMedia(WIDE_WINDOW).matches;
}

/** Whether all parts of the workspace are visible at once. Follows the window. */
export function useIsWide(): boolean {
  return useSyncExternalStore(subscribe, readIsWide);
}
