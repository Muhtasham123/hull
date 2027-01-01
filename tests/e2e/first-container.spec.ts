import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { LessonPage } from './lesson-page';
import { HOST_PROMPT, ShellPage } from './shell-page';

const COMMAND = 'docker run hello-world';

let lesson: LessonPage;

test.beforeEach(({ page }) => {
  test.slow();
  lesson = new LessonPage(page);
});

/** Presses Tab until the wanted element has the focus, as someone without a mouse does. */
async function tabTo(page: Page, wanted: ReturnType<Page['getByRole']>): Promise<void> {
  for (let presses = 0; presses < 80; presses += 1) {
    if (await wanted.evaluate((element) => element === document.activeElement)) {
      return;
    }
    await page.keyboard.press('Tab');
  }
  await expect(wanted).toBeFocused();
}

test('goes from the home page to a first container, and on to the first lesson', async ({
  page,
}) => {
  const shell = new ShellPage(page);
  await page.goto('/');
  await shell.waitForPrompt(`${HOST_PROMPT} ${COMMAND}`);
  await expect(lesson.machine.position).toHaveCount(0);
  await shell.input.focus();
  await page.keyboard.press('Enter');
  await shell.waitForPrompt();
  await shell.waitForText('For more examples and ideas, visit:');
  await lesson.machine.waitUntilStill();
  await expect(lesson.machine.container(/^container .*exited \(0\)/)).toHaveCount(1);

  await page.getByRole('link', { name: 'Start with the first lesson' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Why containers exist');
  await lesson.shell.waitForPrompt();
});

test('puts a command of the lesson at the prompt without running it', async ({ page }) => {
  await lesson.open();
  await lesson.insertButton(COMMAND).click();
  await lesson.shell.waitForPrompt(`${HOST_PROMPT} ${COMMAND}`);
  await expect(lesson.shell.input).toBeFocused();
  await page.waitForTimeout(500);
  await expect(lesson.machine.image('hello-world', 'latest')).toHaveCount(0);

  await page.keyboard.press('Enter');
  await lesson.shell.waitForPrompt();
  await lesson.shell.waitForText('For more examples and ideas, visit:');
  await lesson.machine.waitUntilStill();
  await expect(lesson.machine.image('hello-world', 'latest')).toBeVisible();
  await expect(lesson.machine.container(/^container .*exited \(0\)/)).toHaveCount(1);
});

test('finishes the lab, remembers it after a reload, and starts it again', async ({ page }) => {
  await lesson.open();
  await expect(lesson.taskSummary(0)).toBeVisible();
  await lesson.shell.input.focus();
  await lesson.shell.run(COMMAND);
  await expect(lesson.taskSummary(1)).toBeVisible();
  await lesson.shell.clear();
  const second = await lesson.shell.run('docker container run hello-world:latest');
  expect(second.join('\n')).not.toContain('Unable to find image');
  await expect(lesson.taskSummary(2)).toContainText('This lesson is complete.');

  await page.reload();
  await lesson.shell.waitForPrompt();
  await lesson.shell.waitForText('Welcome back. Your machine is as you left it.');
  await expect(lesson.taskSummary(2)).toBeVisible();
  await expect(lesson.machine.container(/^container /)).toHaveCount(2);

  await page.goto('/curriculum');
  await expect(page.getByRole('listitem').filter({ hasText: 'Your first container' })).toHaveText(
    /Done$/,
  );
  await page.goto('/');
  const start = page.getByRole('link', { name: 'Continue: Your first container' });
  await expect(start).toHaveAttribute('href', '/learn/foundations/first-container');

  await start.click();
  await lesson.shell.waitForPrompt();
  await page.getByRole('button', { name: 'Reset lab' }).click();
  await expect(page.getByRole('button', { name: 'Keep my work' })).toBeFocused();
  await page.getByRole('button', { name: 'Yes, reset' }).click();
  await expect(lesson.taskSummary(0)).toBeVisible();
  await expect(lesson.machine.container(/^container /)).toHaveCount(0);
  await expect(lesson.machine.image('hello-world', 'latest')).toHaveCount(0);
  await lesson.shell.waitForPrompt();
  expect(await lesson.shell.readRows()).toEqual([HOST_PROMPT]);
});

test('shows the hints of a task one after the other', async ({ page }) => {
  await lesson.open();
  await page.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(lesson.tasks.getByText(/^Hint 1:/)).toBeVisible();
  await expect(lesson.tasks.getByText(/^Hint 2:/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Next hint' }).click();
  await expect(lesson.tasks.getByText(/^Hint 2:/)).toBeVisible();
});

test('can be done with the keyboard alone', async ({ page }) => {
  await lesson.open();
  await tabTo(page, lesson.insertButton(COMMAND));
  await page.keyboard.press('Enter');
  await lesson.shell.waitForPrompt(`${HOST_PROMPT} ${COMMAND}`);
  await page.keyboard.press('Enter');
  await expect(lesson.taskSummary(1)).toBeVisible({ timeout: 20_000 });
  await lesson.shell.waitForPrompt();
  await page.keyboard.press('ArrowUp');
  await lesson.shell.waitForPrompt(`${HOST_PROMPT} ${COMMAND}`);
  await page.keyboard.press('Enter');
  await expect(lesson.taskSummary(2)).toBeVisible({ timeout: 20_000 });

  // Out of the shell, forward to the tasks.
  await lesson.shell.waitForPrompt();
  await page.keyboard.press('Escape');
  await tabTo(page, lesson.taskSummary(2));
  await page.keyboard.press('Enter');
  await expect(lesson.tasks.getByRole('listitem').first()).toContainText('Done:');
});

test('moves the lines between the parts with the mouse and the keys', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await lesson.open();
  const heading = page.getByRole('heading', { level: 2, name: 'The idea' });
  const line = page.getByRole('separator', { name: 'Width of the lesson text' });
  const widthOf = async () => (await heading.boundingBox())?.width ?? 0;
  const [before, box] = [await widthOf(), await line.boundingBox()];
  const from = { x: (box?.x ?? 0) + (box?.width ?? 0) / 2, y: 450 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 150, from.y, { steps: 5 });
  await page.mouse.up();
  // The page draws the last step of the drag a moment later. One step is 30 pixels.
  await expect.poll(widthOf).toBeLessThan(before - 135);
  const narrow = await widthOf();
  await expect(line).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(widthOf).toBeGreaterThan(narrow);

  const across = page.getByRole('separator', { name: 'Size of the machine view' });
  await across.focus();
  const share = Number(await across.getAttribute('aria-valuenow'));
  await page.keyboard.press('ArrowUp');
  await expect(across).toHaveAttribute('aria-valuenow', String(share - 2));
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('gives the shell the keyboard after Insert with reduced motion too', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const lesson = new LessonPage(page);
    await lesson.open();
    await page
      .getByRole('button', { name: /^Insert command/ })
      .first()
      .click();
    await expect(lesson.view('Shell')).toHaveAttribute('aria-pressed', 'true');
    await expect(lesson.shell.input).toBeFocused();
  });

  test('shows one part at a time and still finishes the lab', async ({ page }) => {
    await page.goto('/learn/foundations/first-container');
    await expect(lesson.view('Lesson')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(lesson.machine.objects).not.toBeVisible();

    // Insert goes to the shell, where Enter runs the command.
    await lesson.insertButton(COMMAND).click();
    await expect(lesson.view('Shell')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { level: 1 })).not.toBeVisible();
    await expect(lesson.shell.input).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(lesson.taskSummary(1)).toBeVisible({ timeout: 20_000 });

    await expect(lesson.view('Machine')).toHaveAccessibleName(/shows what your command did/);
    await lesson.view('Machine').click();
    await expect(lesson.machine.image('hello-world', 'latest')).toBeVisible();
    await expect(lesson.view('Machine')).toHaveAccessibleName('Machine');

    await lesson.view('Shell').click();
    await lesson.shell.waitForPrompt();
    await lesson.shell.input.focus();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await expect(lesson.taskSummary(2)).toBeVisible({ timeout: 20_000 });
    await lesson.view('Lesson').click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});
