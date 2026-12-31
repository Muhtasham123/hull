import { expect, test } from '@playwright/test';

const PATH = '/learn/foundations/why-containers';
const QUESTION = 'The program adds up two prices and gets the wrong total.';

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? 'with JavaScript' : 'without JavaScript', () => {
    test.use({ javaScriptEnabled });

    test('opens the answers of the exercise with the mouse and the keyboard', async ({ page }) => {
      await page.goto(PATH);
      const answer = page.getByText('The mistake is in the program.');
      const question = page.getByText(QUESTION);
      await expect(answer).not.toBeVisible();
      await question.click();
      await expect(answer).toBeVisible();
      await question.press('Enter');
      await expect(answer).not.toBeVisible();
      await question.press('Enter');
      await expect(answer).toBeVisible();
    });
  });
}

test('is done after reading to the end, and leads to the next lesson', async ({ page }) => {
  // It opens five pages, and test computers are slow.
  test.slow();
  const mark = page
    .getByRole('listitem')
    .filter({ hasText: 'Why containers exist' })
    .locator('[data-lesson-mark]');
  await page.goto(PATH);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Why containers exist');
  await page.goto('/curriculum');
  await expect(mark).not.toHaveText('Done');

  await page.goto(PATH);
  const next = page.getByRole('navigation', { name: 'Lessons' }).getByRole('link');
  await next.scrollIntoViewIfNeeded();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('hull:progress')))
    .toContain('completedAtMs');
  await next.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your first container');
  await page.goto('/curriculum');
  await expect(mark).toHaveText('Done');
});
