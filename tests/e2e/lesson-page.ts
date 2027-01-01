import type { Locator, Page } from '@playwright/test';
import { MachinePage } from './machine-page';
import { ShellPage } from './shell-page';

export const LESSON_PATH = '/learn/foundations/first-container';
/** Every written lesson. */
export const LESSON_PATHS = [
  '/learn/foundations/why-containers',
  LESSON_PATH,
  '/learn/foundations/containers-vs-vms',
  '/learn/foundations/architecture',
  '/learn/foundations/shell-basics',
  '/learn/images/image-vs-container',
  '/learn/images/layers',
  '/learn/images/listing',
  '/learn/images/tags-and-digests',
  '/learn/images/cleanup',
  '/learn/containers/lifecycle',
  '/learn/containers/detached',
  '/learn/containers/logs',
  '/learn/containers/ports',
  '/learn/containers/exec',
  '/learn/containers/environment',
  '/learn/containers/exit-codes',
  '/learn/containers/limits-and-restarts',
  '/learn/containers/files',
];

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
    return this.tasks.getByRole('button', { name: new RegExp(`^Tasks ${String(done)}/`) });
  }

  /** A button of the bar at the bottom of a narrow screen. */
  view(name: 'Lesson' | 'Machine' | 'Shell'): Locator {
    return this.page
      .getByRole('group', { name: 'View' })
      .getByRole('button', { name: new RegExp(`^${name}`) });
  }
}
