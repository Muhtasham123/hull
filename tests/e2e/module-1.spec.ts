import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { LessonPage } from './lesson-page';

/*
 * Goes through the module as a beginner does: in order, from the home page, running every
 * command of each lesson and then the lab.
 */

interface LessonWalk {
  name: string;
  title: string;
  /** The commands with an Insert button, in the order of the text. */
  commands: readonly string[];
  /** What is still to do for the lab after those. */
  labLines: readonly string[];
}

const LESSONS: readonly LessonWalk[] = [
  { name: 'why-containers', title: 'Why containers exist', commands: [], labLines: [] },
  {
    name: 'first-container',
    title: 'Your first container',
    commands: ['docker run hello-world', 'docker run hello-wrld'],
    labLines: ['docker run hello-world'],
  },
  {
    name: 'containers-vs-vms',
    title: 'Containers and virtual machines',
    commands: ['uname -a', 'docker run alpine uname -a', 'docker run uname -a'],
    labLines: ['docker run ubuntu uname -a'],
  },
  {
    name: 'architecture',
    title: 'How Docker is built',
    commands: [
      'docker version',
      'docker pull hello-world',
      'docker info',
      'docker verison',
      'docker rm web',
    ],
    labLines: ['docker pull redis'],
  },
  {
    name: 'shell-basics',
    title: 'Shell basics you need',
    commands: [
      'mkdir notes',
      'ls',
      'cd notes',
      "echo 'buy milk' > list.txt",
      'cat list.txt',
      'pwd',
      "echo 'call Sam' >> list.txt",
      'cat list.txt | grep milk',
      'cat list.txt | wc -l',
      'docker version | grep Version',
      'cd ..',
      'cat list.txt',
    ],
    labLines: [
      'mkdir project',
      "echo 'my first file' > project/notes.txt",
      'docker version | grep Version > project/versions.txt',
    ],
  },
];

const ANY_PROMPT = /^student@hull:~\S*\$$/;

/** One way of using the page: how to press something, and how to run a command of the text. */
interface Hands {
  press: (target: Locator) => Promise<void>;
  runFromText: (lesson: LessonPage, commands: readonly string[], index: number) => Promise<void>;
}

const MOUSE: Hands = {
  press: (target) => target.click(),
  runFromText: async (lesson, commands, index) => {
    const command = commands[index] ?? '';
    await lesson.insertButton(command).nth(repeatOf(commands, index)).click();
    await lesson.shell.runTypedLine(command, ANY_PROMPT);
  },
};

const KEYBOARD: Hands = {
  press: async (target) => {
    await tabTo(target);
    await target.page().keyboard.press('Enter');
  },
  runFromText: async (lesson, commands, index) => {
    const command = commands[index] ?? '';
    if (index > 0) {
      // The shell has the keyboard now. Going back to the text each time takes minutes.
      await lesson.shell.run(command, ANY_PROMPT);
      return;
    }
    await tabTo(lesson.insertButton(command));
    await lesson.page.keyboard.press('Enter');
    await expect(lesson.shell.input).toBeFocused();
    await lesson.shell.runTypedLine(command, ANY_PROMPT);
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
function repeatOf(commands: readonly string[], index: number): number {
  return commands.slice(0, index).filter((command) => command === commands[index]).length;
}

async function finishLesson(page: Page, walk: LessonWalk, hands: Hands): Promise<void> {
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

for (const [name, hands] of [
  ['the mouse', MOUSE],
  ['only the keyboard', KEYBOARD],
] as const) {
  test(`goes through all lessons in order with ${name}`, async ({ page }) => {
    // Every command plays at its normal speed, as for a student.
    test.setTimeout(600_000);
    await page.goto('/');
    await hands.press(page.getByRole('link', { name: 'Start with the first lesson' }));
    for (const [index, walk] of LESSONS.entries()) {
      await finishLesson(page, walk, hands);
      const following = LESSONS[index + 1];
      if (following !== undefined) {
        const neighbours = page.getByRole('navigation', { name: 'Lessons' });
        await hands.press(neighbours.getByRole('link', { name: following.title }));
      }
    }
    await page.goto('/curriculum');
    for (const reload of [false, true]) {
      if (reload) {
        await page.reload();
      }
      for (const { title } of LESSONS) {
        const mark = page.getByRole('listitem').filter({ hasText: title });
        await expect(mark.locator('[data-lesson-mark]')).toHaveText('Done');
      }
    }
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const { name, title, commands, labLines } of LESSONS.slice(2)) {
    test(`finishes ${name}`, async ({ page }) => {
      test.slow();
      const lesson = new LessonPage(page);
      await page.goto(`/learn/foundations/${name}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
      for (const [index, command] of commands.entries()) {
        await lesson.view('Lesson').click();
        await lesson.insertButton(command).nth(repeatOf(commands, index)).click();
        await expect(lesson.view('Shell')).toHaveAttribute('aria-pressed', 'true');
        await lesson.shell.runTypedLine(command, ANY_PROMPT);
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
    });
  }
});

test('shows output with the spaces that Docker prints', async ({ page }) => {
  await page.goto('/learn/foundations/architecture');
  expect(await page.getByLabel('Output').allTextContents()).toContain(
    [
      'Server: Docker Engine - Community',
      ' Engine:',
      '  Version:          29.10.2',
      '  API version:      1.57 (minimum version 1.40)',
    ].join('\n'),
  );
});
