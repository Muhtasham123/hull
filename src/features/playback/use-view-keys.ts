import { useEffect } from 'react';
import type { RefObject } from 'react';
import { pressViewKey } from './playback-controls';

/** In these parts a space belongs to the focused control, as everywhere on the web. */
export const OWN_SPACE_ATTRIBUTE = 'data-owns-space';

/**
 * Listens for the shortcuts of the machine view, but only while the focus is inside it. The
 * shell is another element, so what is typed there never gets here.
 */
export function useViewKeys(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = ref.current;
    if (element === null) {
      return undefined;
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.altKey || event.metaKey || isOwnSpace(event)) {
        return;
      }
      if (event.repeat && event.key === ' ') {
        event.preventDefault();
        return;
      }
      if (pressViewKey(event.key)) {
        event.preventDefault();
      }
    };
    // Firefox presses a button when the space key goes up again.
    const handleKeyUp = (event: KeyboardEvent): void => {
      if (event.key === ' ' && !isOwnSpace(event)) {
        event.preventDefault();
      }
    };
    element.addEventListener('keydown', handleKeyDown);
    element.addEventListener('keyup', handleKeyUp);
    return () => {
      element.removeEventListener('keydown', handleKeyDown);
      element.removeEventListener('keyup', handleKeyUp);
    };
  }, [ref]);
}

function isOwnSpace(event: KeyboardEvent): boolean {
  const { target } = event;
  return (
    event.key === ' ' &&
    target instanceof Element &&
    target.closest(`[${OWN_SPACE_ATTRIBUTE}]`) !== null
  );
}
