import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { LessonPage } from './lesson-page';

/*
 * Goes through a module as a beginner does: in order, running every command of each lesson
 * and then the lab. The spec of each module says which lessons and commands it has.
 */

export interface LessonWalk {
  name: string;
  title: string;
  /** The commands with an Insert button, in the order of the text. */
  commands: readonly string[];
  /** What is still to do for the lab after those. */
  labLines: readonly string[];
}

export const ANY_PROMPT = /^student@hull:~\S*\$$/;
/** The end of "[y/N]", which "docker image prune" asks. On a phone it can start a row earlier. */
const QUESTION = /N\]$/;

function doesAsk(command: string): boolean {
  return command === 'docker image prune';
}

/** What the last row ends with once the command is done, or waits for an answer. */
export function promptAfter(command: string): RegExp {
  return doesAsk(command) ? QUESTION : ANY_PROMPT;
}

/** Says yes to a command that asks first. Any other command is done already. */
export async function answerQuestion(lesson: LessonPage, command: string): Promise<void> {
  if (doesAsk(command)) {
    await lesson.shell.type('y');
    await lesson.page.keyboard.press('Enter');
    await lesson.shell.waitForPrompt(ANY_PROMPT);
  }
}

/** One way of using the page: how to press something, and how to run a command of the text. */
export interface Hands {
  press: (target: Locator) => Promise<void>;
  runFromText: (lesson: LessonPage, commands: readonly string[], index: number) => Promise<void>;
}

export const MOUSE: Hands = {
  press: (target) => target.click(),
  runFromText: async (lesson, commands, index) => {
    const command = commands[index] ?? '';
    await lesson.insertButton(command).nth(repeatOf(commands, index)).click();
    await lesson.shell.runTypedLine(command, promptAfter(command));
    await answerQuestion(lesson, command);
  },
};

export const KEYBOARD: Hands = {
  press: async (target) => {
    await tabTo(target);
    await target.page().keyboard.press('Enter');
  },
  runFromText: async (lesson, commands, index) => {
    const command = commands[index] ?? '';
    if (index > 0) {
      // The shell has the keyboard now. Going back to the text each time takes minutes.
      await lesson.shell.run(command, promptAfter(command));
      await answerQuestion(lesson, command);
      return;
    }
    await tabTo(lesson.insertButton(command));
    await lesson.page.keyboard.press('Enter');
    await expect(lesson.shell.input).toBeFocused();
    await lesson.shell.runTypedLine(command, promptAfter(command));
    await answerQuestion(lesson, command);
  },
};

/** Presses Tab, or Shift+Tab when the target comes earlier in the page, until it has the focus. */
async function tabTo(target: Locator): Promise<void> {
  const page = target.page();
  // Safari passes over links with Tab unless Option is held, and the WebKit of these tests has
  // no key that reaches them (home.spec.ts). There a link gets the focus directly.
  const isWebKit = page.context().browser()?.browserType().name() === 'webkit';
  if (isWebKit && (await target.evaluate((element) => element.tagName === 'A'))) {
    await target.focus();
    return;
  }
  for (let presses = 0; presses < 150; presses += 1) {
    const place = await target.evaluate((element) => {
      const active = document.activeElement;
      if (active === element) {
        return 'here';
      }
      const isEarlier =
        active !== null &&
        active !== document.body &&
        (active.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
      return isEarlier ? 'earlier' : 'later';
    });
    if (place === 'here') {
      return;
    }
    await page.keyboard.press(place === 'earlier' ? 'Shift+Tab' : 'Tab');
  }
  await expect(target).toBeFocused();
}

/** The place of a command among the Insert buttons with the same command. */
export function repeatOf(commands: readonly string[], index: number): number {
  return commands.slice(0, index).filter((command) => command === commands[index]).length;
}

export async function finishLesson(page: Page, walk: LessonWalk, hands: Hands): Promise<void> {
  const lesson = new LessonPage(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(walk.title);
  await lesson.shell.waitForPrompt();
  await expect(page.getByRole('button', { name: /^Insert command/ })).toHaveCount(
    walk.commands.length,
  );
  for (const index of walk.commands.keys()) {
    await hands.runFromText(lesson, walk.commands, index);
  }
  for (const line of walk.labLines) {
    await lesson.shell.run(line, ANY_PROMPT);
  }
  if (walk.labLines.length > 0) {
    await expect(lesson.tasks).toContainText('This lesson is complete.');
    await page.keyboard.press('Escape');
  }
}

/** Goes through all lessons with the given hands, from the page that is open now. */
export async function walkThrough(
  page: Page,
  lessons: readonly LessonWalk[],
  hands: Hands,
): Promise<void> {
  for (const [index, walk] of lessons.entries()) {
    await finishLesson(page, walk, hands);
    const following = lessons[index + 1];
    if (following !== undefined) {
      const neighbours = page.getByRole('navigation', { name: 'Lessons' });
      await hands.press(neighbours.getByRole('link', { name: following.title }));
    }
  }
}

/** The curriculum shows every lesson as done, also after the page was loaded again. */
export async function expectAllDone(page: Page, lessons: readonly LessonWalk[]): Promise<void> {
  await page.goto('/curriculum');
  for (const reload of [false, true]) {
    if (reload) {
      await page.reload();
    }
    for (const { title } of lessons) {
      const mark = page.getByRole('listitem').filter({ hasText: title });
      await expect(mark.locator('[data-lesson-mark]')).toHaveText('Done');
    }
  }
}

/** One lesson at the width of a phone, where the text, the picture and the shell take turns. */
export async function finishOnPhone(page: Page, path: string, walk: LessonWalk): Promise<void> {
  const { title, commands, labLines } = walk;
  const lesson = new LessonPage(page);
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  for (const [index, command] of commands.entries()) {
    await lesson.view('Lesson').click();
    await lesson.insertButton(command).nth(repeatOf(commands, index)).click();
    await expect(lesson.view('Shell')).toHaveAttribute('aria-pressed', 'true');
    await lesson.shell.runTypedLine(command, promptAfter(command));
    await answerQuestion(lesson, command);
  }
  for (const line of labLines) {
    await lesson.shell.run(line, ANY_PROMPT);
  }
  await expect(lesson.tasks).toContainText('This lesson is complete.');
  await lesson.view('Machine').click();
  await expect(lesson.machine.objects).toBeAttached();

  await page.reload();
  await lesson.view('Shell').click();
  await expect(lesson.tasks).toContainText('This lesson is complete.');
}
