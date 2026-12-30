import type { ILink, Terminal } from '@xterm/xterm';

/** The words of the engine's hint that name the page. The hint is the same on every page. */
const LINK_TEXT = 'Commands page';
const COMMAND_REFERENCE = '/commands';

/**
 * Makes the words "Commands page" in the shell a link. The hint also says where the page is
 * in the menu, because the keyboard cannot reach a link inside a terminal.
 */
export function linkCommandReference(terminal: Terminal): void {
  terminal.registerLinkProvider({
    provideLinks: (row, onFound) => {
      const text = terminal.buffer.active.getLine(row - 1)?.translateToString(true) ?? '';
      const start = text.indexOf(LINK_TEXT);
      onFound(start === -1 ? undefined : [makeLink(row, start + 1)]);
    },
  });
}

function makeLink(row: number, firstColumn: number): ILink {
  return {
    text: LINK_TEXT,
    range: {
      start: { x: firstColumn, y: row },
      end: { x: firstColumn + LINK_TEXT.length - 1, y: row },
    },
    // A new tab, because leaving this page would clear the screen of the shell.
    activate: () => {
      window.open(COMMAND_REFERENCE, '_blank', 'noopener');
    },
  };
}
