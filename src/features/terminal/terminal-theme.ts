import type { ITheme } from '@xterm/xterm';
import { ACCENT_COLOR_NUMBER, MUTED_COLOR_NUMBER } from './terminal-colors';

/*
 * xterm.js needs real color values, so they are read once from the CSS variables of
 * src/styles/tokens.css. No color is written down here.
 */

/** The first color number after the 16 basic ones, where "extendedAnsi" starts. */
const FIRST_EXTENDED_COLOR = 16;

export interface TerminalLook {
  theme: ITheme;
  fontFamily: string;
}

export function readTerminalLook(element: Element): TerminalLook {
  const styles = getComputedStyle(element);
  const read = (name: string): string => styles.getPropertyValue(name).trim();
  const extendedAnsi: string[] = [];
  extendedAnsi[MUTED_COLOR_NUMBER - FIRST_EXTENDED_COLOR] = read('--color-muted');
  extendedAnsi[ACCENT_COLOR_NUMBER - FIRST_EXTENDED_COLOR] = read('--color-accent');
  return {
    fontFamily: read('--font-mono'),
    theme: {
      background: read('--color-void'),
      foreground: read('--color-text'),
      cursor: read('--color-accent'),
      cursorAccent: read('--color-on-accent'),
      selectionBackground: read('--color-accent'),
      selectionForeground: read('--color-on-accent'),
      selectionInactiveBackground: read('--color-line-strong'),
      scrollbarSliderBackground: read('--color-line'),
      scrollbarSliderHoverBackground: read('--color-line-strong'),
      scrollbarSliderActiveBackground: read('--color-line-strong'),
      black: read('--color-void'),
      red: read('--color-error'),
      green: read('--color-success'),
      yellow: read('--color-warning'),
      blue: read('--color-info'),
      magenta: read('--color-image'),
      cyan: read('--color-container'),
      white: read('--color-text'),
      brightBlack: read('--color-faint'),
      brightRed: read('--color-error'),
      brightGreen: read('--color-success'),
      brightYellow: read('--color-warning'),
      brightBlue: read('--color-info'),
      brightMagenta: read('--color-image'),
      brightCyan: read('--color-container'),
      brightWhite: read('--color-text'),
      extendedAnsi,
    },
  };
}
