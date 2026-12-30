import { createLine } from '../plan/plan-builder';
import type { OutputLine } from '../types/plan';

/*
 * One screen of a program that draws again and again, with the control codes "docker stats"
 * and "top" send (docs/real-output/19-live-screens.md): from the top left corner, each row
 * over the one before, and nothing left below.
 */

const CURSOR_HOME = '\u001b[H';
const CLEAR_REST_OF_ROW = '\u001b[K';
const CLEAR_BELOW = '\u001b[J';

/** The cursor stays at the end of the last row. */
export function createFrame(rows: readonly string[]): OutputLine {
  const text = rows.map((row) => `${row}${CLEAR_REST_OF_ROW}`).join('\r\n');
  return {
    ...createLine(`${CURSOR_HOME}${text}${CLEAR_BELOW}`),
    hasNewline: false,
    controlsScreen: true,
  };
}
