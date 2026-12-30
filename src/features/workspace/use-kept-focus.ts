import { useEffect } from 'react';
import type { RefObject } from 'react';

/**
 * Keeps the focus inside a part of the page when the focused control goes away, such as a
 * container that is removed or the button "Back to now". Without this the focus would drop
 * to the page, and someone who uses the keyboard would have to walk back.
 */
export function useKeptFocus(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = ref.current;
    if (element === null) {
      return undefined;
    }
    let focused: Node | null = null;
    const rememberFocus = ({ target }: Event): void => {
      focused = target instanceof Node && element.contains(target) ? target : null;
    };
    const observer = new MutationObserver(() => {
      if (focused === null || focused.isConnected) {
        return;
      }
      focused = null;
      if (document.activeElement === null || document.activeElement === document.body) {
        element.focus({ preventScroll: true });
      }
    });
    observer.observe(element, { childList: true, subtree: true });
    document.addEventListener('focusin', rememberFocus);
    document.addEventListener('pointerdown', rememberFocus);
    return () => {
      observer.disconnect();
      document.removeEventListener('focusin', rememberFocus);
      document.removeEventListener('pointerdown', rememberFocus);
    };
  }, [ref]);
}
