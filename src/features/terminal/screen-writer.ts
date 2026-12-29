import type { OutputLine } from '@/engine';
import { colorOutput } from './terminal-colors';
import { findEnd } from './text-layout';

/*
 * Turns the output of a step into what the terminal receives. It remembers two things:
 * text that did not end its line, and the lines that later ones may replace, such as the
 * progress of "docker pull".
 */

/** What the writer has to know about the terminal. */
export interface TerminalSize {
  columns: number;
  rows: number;
}

/** The terminal itself. The function is called once the text is on the screen. */
export interface TerminalScreen extends TerminalSize {
  write: (text: string, onWritten?: () => void) => void;
}

/** Text at the start of the row the cursor is on, as after "echo -n". */
export interface OpenText {
  plain: string;
  colored: string;
}

const NEW_LINE = '\r\n';
const CLEAR_ROW = '\u001b[2K';
const NOTHING_OPEN: OpenText = { plain: '', colored: '' };

export class ScreenWriter {
  private open: OpenText = NOTHING_OPEN;
  /** Rows printed since the command started. */
  private printedRows = 0;
  /** The row each replaceable line is on, counted the same way. */
  private readonly rowsByKey = new Map<string, number>();

  get openText(): OpenText {
    return this.open;
  }

  /** Forgets the lines of the command before, which nothing can replace any more. */
  startCommand(): void {
    this.open = NOTHING_OPEN;
    this.printedRows = 0;
    this.rowsByKey.clear();
  }

  /** Text the terminal shows by itself, such as "^C" or what is typed into a container. */
  echo(text: string): string {
    this.open = { plain: this.open.plain + text, colored: this.open.colored + text };
    return text;
  }

  endRow(): string {
    this.open = NOTHING_OPEN;
    this.printedRows += 1;
    return NEW_LINE;
  }

  print(lines: readonly OutputLine[], size: TerminalSize): string {
    return lines.map((line) => this.printLine(line, size)).join('');
  }

  private printLine(line: OutputLine, size: TerminalSize): string {
    // A program that draws the whole screen, such as "clear" or "top", knows where it writes.
    if (line.controlsScreen === true) {
      this.startCommand();
      return line.hasNewline ? `${line.text}${NEW_LINE}` : line.text;
    }
    const wholeText = withoutControlCodes(line.text);
    // A line that others replace must stay on one row, or it would cover the row below it.
    const text = line.replaceKey === null ? wholeText : wholeText.slice(0, size.columns);
    const colored = colorOutput(text, line.tone);
    const row = line.replaceKey === null ? undefined : this.rowsByKey.get(line.replaceKey);
    if (row !== undefined) {
      return this.replaceRow(row, colored, size);
    }
    if (line.replaceKey !== null) {
      this.rowsByKey.set(line.replaceKey, this.printedRows);
    }
    const start = this.open;
    if (!line.hasNewline) {
      this.open = { plain: start.plain + text, colored: start.colored + colored };
      return colored;
    }
    this.open = NOTHING_OPEN;
    const end = findEnd(start.plain + text, size.columns);
    const isFullRow = end.column === 0 && end.row > 0;
    this.printedRows += isFullRow ? end.row : end.row + 1;
    return `${colored}${NEW_LINE}`;
  }

  /** Goes up to the row, writes it again and comes back. A row that scrolled away stays. */
  private replaceRow(row: number, colored: string, size: TerminalSize): string {
    const rowsUp = this.printedRows - row;
    if (rowsUp >= size.rows) {
      return '';
    }
    return `\u001b[${String(rowsUp)}A\r${CLEAR_ROW}${colored}\u001b[${String(rowsUp)}B\r`;
  }
}

/** Text from a student's file must not be able to take over the screen. Tabs may stay. */
function withoutControlCodes(text: string): string {
  // eslint-disable-next-line no-control-regex -- control characters are what this removes
  return text.replace(/\u001b\[[0-9;?]*[ -/]*[@-~]|[\u0000-\u0008\u000a-\u001f\u007f-\u009f]/g, '');
}
