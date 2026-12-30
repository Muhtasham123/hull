import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { LessonPage } from './lesson-page';

test.beforeEach(() => {
  test.slow();
});

/** Finishes the first task, to show that the page works whatever happened to its storage. */
async function finishFirstTask(page: Page): Promise<void> {
  const lesson = new LessonPage(page);
  await lesson.open();
  await lesson.shell.input.focus();
  await lesson.shell.run('docker run hello-world');
  await expect(lesson.taskSummary(1)).toBeVisible();
}

test('works without saving when the browser blocks storage, and says so', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      },
    });
  });
  await finishFirstTask(page);
  await expect(page.getByText('your progress will not be saved')).toBeVisible();
  for (const path of ['/', '/curriculum']) {
    await page.goto(path);
    await expect(page.getByText('your progress will not be saved')).toBeVisible();
  }
  expect(problems).toEqual([]);
});

test('works with damaged progress, and saves again after the student agrees', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('damaged') === null) {
      sessionStorage.setItem('damaged', 'yes');
      localStorage.setItem('hull:progress', '{"version":1,"data":{"lessons":');
    }
  });
  await finishFirstTask(page);
  await expect(page.getByText('new progress will not be saved')).toBeVisible();
  await page.getByRole('button', { name: 'Start again with no progress' }).click();
  await expect(page.getByText('new progress will not be saved')).toBeHidden();
  await page.goto('/curriculum');
  await expect(page.getByText('Started')).toBeVisible();
});

test('keeps the settings', async ({ page }) => {
  const lesson = new LessonPage(page);
  await lesson.open();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Text size in the shell').selectOption('20');
  await page.getByLabel('Movement in the machine view').selectOption('reduced');
  await page.getByRole('button', { name: 'Close settings' }).click();
  await expect(page.locator('.xterm-rows')).toHaveCSS('font-size', '20px');
  await page.reload();
  await lesson.shell.waitForPrompt();
  await expect(page.locator('.xterm-rows')).toHaveCSS('font-size', '20px');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByLabel('Movement in the machine view')).toHaveValue('reduced');
});
