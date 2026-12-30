/*
 * Turns what xterm sends for each key press, or for pasted text, into named keys. The
 * line editor then never sees a control code.
 */

export type EditorKey =
  | { kind: 'text'; text: string }
  | { kind: 'move'; to: Movement }
  | { kind: 'delete'; what: Deletion }
  | { kind: 'history'; direction: 'older' | 'newer' }
  | { kind: 'enter' }
  | { kind: 'complete' }
  | { kind: 'interrupt' }
  /** Ctrl+D: deletes a character, or leaves the shell when the line is empty. */
  | { kind: 'end-of-input' }
  | { kind: 'clear-screen' };

export type Movement = 'left' | 'right' | 'start' | 'end' | 'word-left' | 'word-right';
export type Deletion =
  'character-before' | 'character-after' | 'to-start' | 'to-end' | 'word-before';

const PASTE_START = '\u001b[200~';
const PASTE_END = '\u001b[201~';

const KEY_CODES: Readonly<Record<string, EditorKey>> = {
  '\r': { kind: 'enter' },
  '\n': { kind: 'enter' },
  '\t': { kind: 'complete' },
  '\u007f': { kind: 'delete', what: 'character-before' },
  // Ctrl+Backspace. Most browsers keep Ctrl+W for closing the tab, so this has to do its work.
  '\b': { kind: 'delete', what: 'word-before' },
  // Ctrl and a letter
  '\u0001': { kind: 'move', to: 'start' },
  '\u0002': { kind: 'move', to: 'left' },
  '\u0003': { kind: 'interrupt' },
  '\u0004': { kind: 'end-of-input' },
  '\u0005': { kind: 'move', to: 'end' },
  '\u0006': { kind: 'move', to: 'right' },
  '\u000b': { kind: 'delete', what: 'to-end' },
  '\u000c': { kind: 'clear-screen' },
  '\u000e': { kind: 'history', direction: 'newer' },
  '\u0010': { kind: 'history', direction: 'older' },
  '\u0015': { kind: 'delete', what: 'to-start' },
  '\u0017': { kind: 'delete', what: 'word-before' },
  // Arrows, Home, End and Delete, in the forms a terminal can send
  '\u001b[A': { kind: 'history', direction: 'older' },
  '\u001b[B': { kind: 'history', direction: 'newer' },
  '\u001b[C': { kind: 'move', to: 'right' },
  '\u001b[D': { kind: 'move', to: 'left' },
  '\u001bOA': { kind: 'history', direction: 'older' },
  '\u001bOB': { kind: 'history', direction: 'newer' },
  '\u001bOC': { kind: 'move', to: 'right' },
  '\u001bOD': { kind: 'move', to: 'left' },
  '\u001b[H': { kind: 'move', to: 'start' },
  '\u001b[F': { kind: 'move', to: 'end' },
  '\u001bOH': { kind: 'move', to: 'start' },
  '\u001bOF': { kind: 'move', to: 'end' },
  '\u001b[3~': { kind: 'delete', what: 'character-after' },
  // Ctrl or Alt with an arrow, and Alt with a letter, move by words
  '\u001b[1;5C': { kind: 'move', to: 'word-right' },
  '\u001b[1;5D': { kind: 'move', to: 'word-left' },
  '\u001b[1;3C': { kind: 'move', to: 'word-right' },
  '\u001b[1;3D': { kind: 'move', to: 'word-left' },
  '\u001bf': { kind: 'move', to: 'word-right' },
  '\u001bb': { kind: 'move', to: 'word-left' },
  '\u001b\u007f': { kind: 'delete', what: 'word-before' },
};

/** One key: a sequence that starts with Escape, a control character, or plain text. */
const KEY_PATTERN =
  // eslint-disable-next-line no-control-regex -- control characters are what this reads
  /\u001b(?:\[[0-9;]*[A-Za-z~]|O[A-Za-z]|[^[O])?|[\u0000-\u001f\u007f]|[^\u0000-\u001f\u007f]+/g;

/** The keys in what xterm sent, in order. Keys the shell has no use for are left out. */
export function readKeys(data: string): EditorKey[] {
  const keys: EditorKey[] = [];
  let rest = data;
  while (rest !== '') {
    const pasteAt = rest.indexOf(PASTE_START);
    if (pasteAt === -1) {
      return [...keys, ...readTypedKeys(rest)];
    }
    keys.push(...readTypedKeys(rest.slice(0, pasteAt)));
    const pasted = rest.slice(pasteAt + PASTE_START.length);
    const endAt = pasted.indexOf(PASTE_END);
    keys.push(...readPastedText(endAt === -1 ? pasted : pasted.slice(0, endAt)));
    rest = endAt === -1 ? '' : pasted.slice(endAt + PASTE_END.length);
  }
  return keys;
}

function readTypedKeys(data: string): EditorKey[] {
  return (data.match(KEY_PATTERN) ?? []).flatMap((part) => {
    const key = KEY_CODES[part];
    if (key !== undefined) {
      return [key];
    }
    return isPlainText(part) ? [{ kind: 'text' as const, text: part }] : [];
  });
}

/** Every pasted line runs, as if it was typed. A tab only separates words; it completes nothing. */
function readPastedText(pasted: string): EditorKey[] {
  const lines = pasted.replace(/\r\n?/g, '\n').split('\n');
  return lines.flatMap((line, index) => {
    // eslint-disable-next-line no-control-regex -- a pasted control code must not reach the screen
    const text = line.replace(/\t/g, ' ').replace(/[\u0000-\u001f\u007f-\u009f\u241b]/g, '');
    const keys: EditorKey[] = text === '' ? [] : [{ kind: 'text', text }];
    return index < lines.length - 1 ? [...keys, { kind: 'enter' as const }] : keys;
  });
}

function isPlainText(part: string): boolean {
  return part.charCodeAt(0) >= 0x20 && !part.startsWith('\u007f');
}
