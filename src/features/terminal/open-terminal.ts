import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import { onInsertCommand } from '@/lib/insert-command';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { linkCommandReference } from './command-reference-link';
import { TerminalSession } from './terminal-session';
import { readTerminalLook } from './terminal-theme';

/*
 * Puts xterm.js on the page and connects it to the shell. Everything that needs a real
 * browser is here, so the rest of the shell can be tested without one.
 */

/** Times the height of the font itself, which is already a third more than its size. */
const LINE_HEIGHT = 1.1;
const KEPT_ROWS = 5000;
/** What a terminal sends for Ctrl+C. */
const INTERRUPT_KEY = '\u0003';
/** Pasted text then arrives between two marks, so it can be told from typed text. */
const MARK_PASTED_TEXT = '\u001b[?2004h';
const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta']);

interface TerminalOptions {
  /** Called when Esc was pressed, so that the next Tab leaves the shell, and when that is over. */
  onLeavingChange: (isLeaving: boolean) => void;
  /** Called before a command from the lesson text arrives, so that the shell can be shown. */
  onInsert: () => void;
  /** A command that is at the prompt from the start, without the focus. */
  firstLine: string | null;
}

/** Without the font, for example when it is blocked, the shell opens with the next one in line. */
export async function loadTerminalFont(): Promise<void> {
  const { fontFamily } = readTerminalLook(document.documentElement);
  try {
    await document.fonts.load(`${String(readFontSize())}px ${fontFamily}`);
  } catch {
    // The browser then draws with a font of the computer.
  }
  void loadRareLetters(fontFamily);
}

/**
 * The font comes in parts, and the browser fetches a part when one of its letters is first
 * shown. Using the shell must not ask a server for anything, so all parts are fetched now.
 */
async function loadRareLetters(fontFamily: string): Promise<void> {
  const parts = [...document.fonts].filter((face) =>
    fontFamily.includes(face.family.replace(/["']/g, '')),
  );
  await Promise.allSettled(parts.map((part) => part.load()));
}

export interface OpenedTerminal {
  /** Does what Ctrl+C does, for someone whose keyboard has no Ctrl. */
  pressInterrupt: () => void;
  focus: () => void;
  /** Takes the terminal away again. */
  close: () => void;
}

/** Opens a terminal in the element. */
export function openTerminal(element: HTMLElement, options: TerminalOptions): OpenedTerminal {
  const look = readTerminalLook(element);
  const terminal = new Terminal({
    ...look,
    fontSize: readFontSize(),
    lineHeight: LINE_HEIGHT,
    cursorStyle: 'block',
    cursorBlink: false,
    cursorInactiveStyle: 'outline',
    scrollback: KEPT_ROWS,
    screenReaderMode: true,
  });
  const fitAddon = new FitAddon();
  terminal.loadAddon(fitAddon);
  terminal.open(element);
  fitAddon.fit();
  useWorkspaceStore.getState().setTerminalColumns(terminal.cols);
  terminal.write(MARK_PASTED_TEXT);

  const session = new TerminalSession({
    get columns() {
      return terminal.cols;
    },
    get rows() {
      return terminal.rows;
    },
    write: (text, onWritten) => {
      terminal.write(text, onWritten);
    },
  });
  const stopSession = session.start();
  terminal.onData((data) => {
    session.handleData(data);
  });
  terminal.attachCustomKeyEventHandler(createKeyFilter(terminal, options));
  linkCommandReference(terminal);
  if (options.firstLine !== null) {
    session.insertLine(options.firstLine);
  }
  const stopInserting = onInsertCommand((command) => {
    options.onInsert();
    terminal.focus();
    return session.insertLine(command);
  });

  function fitToRoom(): void {
    const wanted = fitAddon.proposeDimensions();
    const hasNewSize = wanted?.cols !== terminal.cols || wanted.rows !== terminal.rows;
    if (wanted === undefined || !hasNewSize) {
      return;
    }
    session.resize(() => {
      fitAddon.fit();
      useWorkspaceStore.getState().setTerminalColumns(terminal.cols);
    });
  }
  const observer = new ResizeObserver(fitToRoom);
  observer.observe(element);
  const stopFollowingSettings = useSettingsStore.subscribe(({ terminalFontSize }) => {
    if (terminal.options.fontSize !== terminalFontSize) {
      terminal.options.fontSize = terminalFontSize;
      fitToRoom();
    }
  });

  return {
    pressInterrupt: () => {
      terminal.focus();
      session.handleData(INTERRUPT_KEY);
    },
    focus: () => {
      terminal.focus();
    },
    close: () => {
      observer.disconnect();
      stopFollowingSettings();
      stopInserting();
      stopSession();
      terminal.dispose();
    },
  };
}

function readFontSize(): number {
  return useSettingsStore.getState().terminalFontSize;
}

/** Decides which keys xterm gets. False leaves a key to the browser. */
function createKeyFilter(terminal: Terminal, { onLeavingChange }: TerminalOptions) {
  let isLeaving = false;
  return (event: KeyboardEvent): boolean => {
    if (event.type !== 'keydown') {
      return true;
    }
    if (MODIFIER_KEYS.has(event.key)) {
      return true;
    }
    const mayLeave = isLeaving;
    isLeaving = event.key === 'Escape';
    if (isLeaving !== mayLeave) {
      onLeavingChange(isLeaving);
    }
    if (event.key === 'Tab') {
      // The browser then moves the focus, as Tab does everywhere else on the page.
      return !mayLeave;
    }
    return !isBrowserShortcut(event, terminal);
  };
}

/** Ctrl+V pastes, and Ctrl+C copies while text is selected, as in the terminal of Windows. */
function isBrowserShortcut(event: KeyboardEvent, terminal: Terminal): boolean {
  const isWithControl = event.ctrlKey && !event.altKey && !event.metaKey;
  const key = event.key.toLowerCase();
  return isWithControl && (key === 'v' || (key === 'c' && terminal.hasSelection()));
}
