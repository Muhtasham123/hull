import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { MachinePage } from './machine-page';
import { ShellPage } from './shell-page';

export const LESSON_PATH = '/learn/foundations/first-container';

/** The lesson page with its text, its machine view, its shell and its tasks. */
export class LessonPage {
  readonly shell: ShellPage;
  readonly machine: MachinePage;
  readonly tasks: Locator;

  constructor(readonly page: Page) {
    this.shell = new ShellPage(page);
    this.machine = new MachinePage(page);
    this.tasks = page.getByRole('region', { name: 'Tasks' });
  }

  async open(): Promise<void> {
    await this.page.goto(LESSON_PATH);
    await this.shell.waitForPrompt();
  }

  insertButton(command: string): Locator {
    return this.page.getByRole('button', { name: `Insert command: ${command}`, exact: true });
  }

  taskSummary(done: number): Locator {
    return this.tasks.getByRole('button', { name: new RegExp(`^Tasks ${String(done)}/2`) });
  }

  /** A button of the bar at the bottom of a narrow screen. */
  view(name: 'Lesson' | 'Machine' | 'Shell'): Locator {
    return this.page
      .getByRole('group', { name: 'View' })
      .getByRole('button', { name: new RegExp(`^${name}`) });
  }
}
