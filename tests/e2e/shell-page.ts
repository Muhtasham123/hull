import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export const HOST_PROMPT = 'student@hull:~$';

/** Opening a shell, pulling and stopping play for some seconds, and test computers are slow. */
const COMMAND_TIMEOUT_MS = 20_000;

/** The shell on the playground, used the way a student uses it: with the keyboard. */
export class ShellPage {
  readonly input: Locator;

  constructor(readonly page: Page) {
    this.input = page.getByRole('textbox', { name: 'Terminal input' });
  }

  async open(): Promise<void> {
    await this.page.goto('/playground');
    await this.waitForPrompt();
    await this.input.focus();
  }

  /** The rows that are on the screen, as a screen reader gets them. */
  async readRows(): Promise<string[]> {
    const rows = await this.page.locator('.xterm-accessibility-tree > *').allTextContents();
    // xterm writes spaces as no-break spaces there.
    return rows.map((row) => row.replaceAll('\u00a0', ' ').trimEnd()).filter((row) => row !== '');
  }

  async type(text: string): Promise<void> {
    await this.page.keyboard.type(text);
  }

  /** Types a line and waits for the next prompt. Returns the rows on the screen. */
  async run(line: string, prompt: string | RegExp = HOST_PROMPT): Promise<string[]> {
    await this.type(line);
    return this.runTypedLine(line, prompt);
  }

  /** Presses Enter once the line stands at the prompt, and waits for the next prompt. */
  async runTypedLine(line: string, prompt: string | RegExp = HOST_PROMPT): Promise<string[]> {
    await this.startTypedLine(line);
    await this.waitForPrompt(prompt);
    return this.readRows();
  }

  /** Presses Enter once the line stands at the prompt, for a command that keeps the shell. */
  async startTypedLine(line: string): Promise<void> {
    // The text for screen readers comes a moment later, and the old prompt must not count.
    await expect.poll(async () => withoutSpaces(await this.readRows())).toMatch(endsWith(line));
    await this.page.keyboard.press('Enter');
  }

  async waitForPrompt(prompt: string | RegExp = HOST_PROMPT): Promise<void> {
    const lastRow = expect.poll(async () => (await this.readRows()).at(-1) ?? '', {
      timeout: COMMAND_TIMEOUT_MS,
    });
    await (typeof prompt === 'string' ? lastRow.toBe(prompt) : lastRow.toMatch(prompt));
  }

  async waitForText(text: string | RegExp): Promise<void> {
    await expect
      .poll(async () => (await this.readRows()).join('\n'), { timeout: COMMAND_TIMEOUT_MS })
      .toMatch(text);
  }

  /** For a narrow screen, where a line can break anywhere. The text has no spaces. */
  async waitForWrappedText(text: RegExp): Promise<void> {
    await expect
      .poll(async () => withoutSpaces(await this.readRows()), { timeout: COMMAND_TIMEOUT_MS })
      .toMatch(text);
  }

  async clear(): Promise<void> {
    await this.page.keyboard.press('Control+l');
    await expect.poll(() => this.readRows()).toEqual([HOST_PROMPT]);
  }

  /** Pastes without the real clipboard, which belongs to the person at the computer. */
  async paste(text: string): Promise<void> {
    await this.input.evaluate((element, pasted) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', pasted);
      const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
      // Firefox empties the data of a paste event made by a script, so it is put back here.
      Object.defineProperty(event, 'clipboardData', { value: clipboardData });
      element.dispatchEvent(event);
    }, text);
  }
}

/** A long line is wrapped over rows, and the space where it was wrapped is not kept. */
function withoutSpaces(rows: readonly string[]): string {
  return rows.join('').replaceAll(' ', '');
}

function endsWith(line: string): RegExp {
  const escaped = line.replaceAll(' ', '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`${escaped}$`);
}
