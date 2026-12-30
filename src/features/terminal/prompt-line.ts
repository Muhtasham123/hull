import { getPromptParts, readUnfinishedLine, suggestCompletions } from '@/engine';
import type { Machine } from '@/engine';
import { findAttachment, selectRecallHistory, useWorkspaceStore } from '@/stores/workspace-store';
import { arrangeInColumns, completeWord } from './complete-word';
import { InputLine } from './input-line';
import { deletePart, EMPTY_LINE, insertText, moveCursor, recallLine } from './line-editor';
import type { EditedLine } from './line-editor';
import type { EditorKey } from './read-keys';
import type { OpenText, ScreenWriter, TerminalScreen } from './screen-writer';
import { colorPrompt } from './terminal-colors';

/*
 * The line being typed, at the prompt or as the answer to a question: what each key does to
 * it, and what is on the screen for it.
 */

/** What a shell shows while a line goes on in the next one. */
const CONTINUATION_PROMPT = '> ';

export class PromptLine {
  /** False while something else has the row of the cursor, such as a running command. */
  isShown = false;
  private readonly input = new InputLine();
  private line: EditedLine = EMPTY_LINE;
  /** The lines before this one of a command that is not finished, joined. */
  private earlierLines = '';
  private hasJustPressedTab = false;
  private shownPrompt: OpenText = { plain: '', colored: '' };

  constructor(
    private readonly screen: TerminalScreen,
    private readonly writer: ScreenWriter,
  ) {}

  /** Shows the prompt on the row of the cursor, with what was typed before it was hidden. */
  show(): void {
    this.input.startOnNewRow();
    this.draw();
  }

  /** What takes the line off the screen. The typed text is kept. */
  hide(): string {
    const erased = this.isShown ? this.input.erase() : '';
    this.isShown = false;
    return erased;
  }

  /** Puts a whole line at the prompt in place of what is typed there. It does not run. */
  replaceLine(text: string): void {
    this.earlierLines = '';
    this.changeLine(insertText(EMPTY_LINE, text));
  }

  /** The shell this line was for is gone. Its row keeps the prompt it had. */
  abandon(): void {
    this.leave(this.shownPrompt);
    this.earlierLines = '';
  }

  handleKey(key: EditorKey): void {
    const isSecondTab = this.hasJustPressedTab && key.kind === 'complete';
    this.hasJustPressedTab = key.kind === 'complete';
    switch (key.kind) {
      case 'text':
        this.changeLine(insertText(this.line, key.text));
        return;
      case 'move':
        this.changeLine(moveCursor(this.line, key.to));
        return;
      case 'delete':
        this.changeLine(deletePart(this.line, key.what));
        return;
      case 'history':
        this.recall(key.direction);
        return;
      case 'enter':
        this.finishLine();
        return;
      case 'complete':
        this.complete(isSecondTab);
        return;
      case 'interrupt':
        this.giveUpLine();
        return;
      case 'end-of-input':
        this.endInput();
        return;
      case 'clear-screen':
        this.clearScreen();
        return;
    }
  }

  private changeLine(line: EditedLine): void {
    this.line = line;
    this.draw();
  }

  private recall(direction: 'older' | 'newer'): void {
    if (!isQuestionOpen()) {
      this.changeLine(recallLine(this.line, selectRecallHistory(store()), direction));
    }
  }

  private finishLine(): void {
    const isAnswer = isQuestionOpen();
    const typed = this.leave();
    if (isAnswer) {
      this.writer.startCommand();
      store().submitAnswer(typed);
      return;
    }
    const command = this.earlierLines + typed;
    const unfinished = readUnfinishedLine(command);
    if (unfinished !== null) {
      this.earlierLines = unfinished;
      this.draw();
      return;
    }
    this.earlierLines = '';
    store().submitLine(command);
  }

  /** Leaves the line on the screen, starts a new row and returns what was typed. */
  private leave(prompt = this.prompt()): string {
    const { text } = this.line;
    this.screen.write(this.input.finish(prompt, this.line, this.screen));
    this.line = EMPTY_LINE;
    this.isShown = false;
    this.writer.startCommand();
    return text;
  }

  private complete(isSecondTab: boolean): void {
    if (isQuestionOpen()) {
      return;
    }
    const { machine } = store();
    const before = this.earlierLines + this.line.text.slice(0, this.line.cursor);
    const completion = suggestCompletions(before, machine);
    const wordStart = completion.wordStart - this.earlierLines.length;
    if (wordStart < 0) {
      return;
    }
    const result = completeWord(this.line, { ...completion, wordStart });
    if (result.kind === 'typed') {
      this.changeLine(result.line);
    } else if (result.kind === 'choices' && isSecondTab) {
      this.showChoices(result.names);
    }
  }

  /** Lists the choices under the line, and shows the line again below them. */
  private showChoices(names: readonly string[]): void {
    const { line } = this;
    this.screen.write(this.input.finish(this.prompt(), line, this.screen));
    for (const row of arrangeInColumns(names, this.screen.columns)) {
      this.screen.write(`${row}\r\n`);
    }
    this.writer.startCommand();
    this.draw();
  }

  private giveUpLine(): void {
    const given = { ...this.line, text: `${this.line.text}^C` };
    this.screen.write(this.input.finish(this.prompt(), given, this.screen));
    this.line = EMPTY_LINE;
    this.earlierLines = '';
    this.isShown = false;
    this.writer.startCommand();
    store().interrupt();
  }

  /** Ctrl+D: on an empty line it leaves a container's shell, and answers a question with nothing. */
  private endInput(): void {
    if (this.line.text !== '') {
      this.changeLine(deletePart(this.line, 'character-after'));
      return;
    }
    if (isQuestionOpen()) {
      this.finishLine();
    } else if (store().machine.sessions.length > 1) {
      this.leave();
      this.earlierLines = '';
      store().submitLine('exit');
    }
  }

  private clearScreen(): void {
    this.screen.write('\u001b[H\u001b[2J');
    // Only a question needs the text in front of the typed line again.
    if (!isQuestionOpen()) {
      this.writer.startCommand();
    }
    this.input.startOnNewRow();
    this.draw();
  }

  private draw(): void {
    this.isShown = true;
    this.shownPrompt = this.prompt();
    this.screen.write(this.input.draw(this.shownPrompt, this.line, this.screen));
  }

  /** What stands in front of the typed text. A question has already printed its own. */
  private prompt(): OpenText {
    const { openText } = this.writer;
    if (isQuestionOpen()) {
      return openText;
    }
    if (this.earlierLines !== '') {
      return { plain: CONTINUATION_PROMPT, colored: CONTINUATION_PROMPT };
    }
    const shown = describePrompt(store().machine);
    return {
      plain: openText.plain + shown.plain,
      colored: openText.colored + shown.colored,
    };
  }
}

function describePrompt(machine: Machine): OpenText {
  const parts = getPromptParts(machine);
  return {
    plain: parts.map((part) => part.text).join(''),
    colored: colorPrompt(parts, machine.sessions.length > 1),
  };
}

function isQuestionOpen(): boolean {
  return findAttachment(store())?.kind === 'question';
}

function store() {
  return useWorkspaceStore.getState();
}
