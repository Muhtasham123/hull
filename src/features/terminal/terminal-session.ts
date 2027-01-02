import type { OutputLine } from '@/engine';
import { findAttachment, useWorkspaceStore } from '@/stores/workspace-store';
import { PromptLine } from './prompt-line';
import { readKeys } from './read-keys';
import type { EditorKey } from './read-keys';
import { ScreenWriter } from './screen-writer';
import type { TerminalScreen } from './screen-writer';

/*
 * Joins the keyboard, the store and the screen. It knows nothing about xterm: it gets the
 * data of key presses and writes text, so tests can use it without a browser.
 */

/** Shown when a saved machine is opened. The text of the earlier visit is not kept. */
const RESTORED_NOTE: OutputLine = {
  stream: 'stdout',
  text: 'Welcome back. Your machine is as you left it.',
  tone: 'dim',
  replaceKey: null,
  hasNewline: true,
};

/** A command from the lesson text, among the keys that wait for the prompt. */
interface InsertedLine {
  kind: 'inserted-line';
  line: string;
}

/** Who gets the keys now. */
type KeyReceiver = 'prompt' | 'question' | 'live-view' | 'nobody';

export class TerminalSession {
  private readonly writer = new ScreenWriter();
  private readonly promptLine: PromptLine;
  /** What came while the prompt was away. The shell reads it in the same order later. */
  private waitingInput: (EditorKey | InsertedLine)[] = [];
  private isResizing = false;
  private lastBatchNumber = 0;
  private shellCount = 1;

  constructor(private readonly screen: TerminalScreen) {
    this.promptLine = new PromptLine(screen, this.writer);
  }

  /** Shows the prompt and follows the store, until the returned function is called. */
  start(): () => void {
    if (store().isRestored) {
      this.screen.write(this.writer.print([RESTORED_NOTE], this.screen));
    }
    this.lastBatchNumber = store().outputBatches.at(-1)?.number ?? 0;
    this.shellCount = store().machine.sessions.length;
    const stopListening = useWorkspaceStore.subscribe(() => {
      this.followStore();
    });
    this.followStore();
    return stopListening;
  }

  handleData(data: string): void {
    for (const key of readKeys(data)) {
      this.receiveKey(key);
    }
  }

  /**
   * Puts a command at the prompt without running it. While something else holds the
   * terminal, it waits for the prompt and this returns false.
   */
  insertLine(line: string): boolean {
    if (this.keyReceiver() !== 'prompt') {
      this.waitingInput.push({ kind: 'inserted-line', line });
      return false;
    }
    this.promptLine.replaceLine(line);
    return true;
  }

  /** Takes the input line away while the terminal gets its new size, and draws it again. */
  resize(applyNewSize: () => void): void {
    if (this.isResizing) {
      return;
    }
    this.isResizing = true;
    this.screen.write(this.promptLine.hide(), () => {
      this.isResizing = false;
      applyNewSize();
      this.followStore();
    });
  }

  private receiveKey(key: EditorKey): void {
    const receiver = this.keyReceiver();
    if (receiver === 'live-view') {
      this.passToLiveView(key);
      return;
    }
    if (receiver === 'nobody') {
      this.keepForLater(key);
      return;
    }
    this.promptLine.handleKey(key);
  }

  private keyReceiver(): KeyReceiver {
    const state = store();
    if (this.isResizing || state.hasCrashed || state.isLoading) {
      return 'nobody';
    }
    if (state.playbackStatus === 'idle') {
      return 'prompt';
    }
    const attachment = findAttachment(state);
    if (attachment?.kind === 'question' || attachment?.kind === 'live-view') {
      return attachment.kind;
    }
    return 'nobody';
  }

  private passToLiveView(key: EditorKey): void {
    if (key.kind === 'interrupt') {
      // "top" reads the keys itself, so the terminal does not show "^C" there.
      const attachment = findAttachment(store());
      const isTop = attachment?.kind === 'live-view' && attachment.program === 'top';
      this.screen.write(isTop ? '' : this.writer.echo('^C'));
      store().interrupt();
    } else if (key.kind === 'text') {
      for (const character of key.text) {
        store().pressKey(character);
      }
    }
  }

  private keepForLater(key: EditorKey): void {
    if (key.kind !== 'interrupt') {
      this.waitingInput.push(key);
      this.echoWhileAttached(key);
      return;
    }
    // As in a real terminal, Ctrl+C also throws away what was typed ahead. A command from the
    // lesson text stays: the student may press Ctrl+C to get the prompt it waits for.
    this.waitingInput = this.waitingInput.filter(({ kind }) => kind === 'inserted-line');
    if (this.isResizing || store().hasCrashed) {
      return;
    }
    this.screen.write(this.writer.echo('^C'));
    store().interrupt();
  }

  /** While a container holds the terminal, the terminal itself shows what is typed. */
  private echoWhileAttached(key: EditorKey): void {
    if (findAttachment(store()) === null) {
      return;
    }
    if (key.kind === 'text') {
      this.screen.write(this.writer.echo(key.text));
    } else if (key.kind === 'enter') {
      this.screen.write(this.writer.endRow());
    }
  }

  private followStore(): void {
    this.printNewOutput();
    this.noticeClosedShell();
    const receiver = this.keyReceiver();
    if (receiver !== 'prompt' && receiver !== 'question') {
      return;
    }
    if (!this.promptLine.isShown) {
      this.promptLine.show();
    }
    this.readWaitingInput();
  }

  private printNewOutput(): void {
    const batches = store().outputBatches.filter((batch) => batch.number > this.lastBatchNumber);
    for (const batch of batches) {
      this.lastBatchNumber = batch.number;
      this.screen.write(this.writer.print(batch.lines, this.screen));
    }
  }

  /** The container of the open shell ended by itself, so the shell before it is back. */
  private noticeClosedShell(): void {
    const count = store().machine.sessions.length;
    if (count < this.shellCount && this.promptLine.isShown) {
      this.promptLine.abandon();
    }
    this.shellCount = count;
  }

  private readWaitingInput(): void {
    const waiting = this.waitingInput;
    this.waitingInput = [];
    for (const input of waiting) {
      if (input.kind === 'inserted-line') {
        this.insertLine(input.line);
      } else {
        this.receiveKey(input);
      }
    }
  }
}

function store() {
  return useWorkspaceStore.getState();
}
