import { expect, test } from '@playwright/test';
import { LESSON_PATH, LESSON_PATHS } from './lesson-page';

test.use({ javaScriptEnabled: false });

for (const width of [360, 1440]) {
  test(`the lesson can be read without JavaScript at ${String(width)} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(LESSON_PATH);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your first container');
    for (const name of ['The idea', 'See it', 'How it works', 'Break it', 'Lab', 'Remember']) {
      await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
    }
    await expect(page.getByText('docker run hello-world').first()).toBeVisible();
    for (const name of ['Image', 'Container']) {
      await expect(page.getByRole('region', { name, exact: true })).toContainText(name);
    }
    // Buttons that would do nothing are not there.
    await expect(page.getByRole('button', { name: /^(Insert|Copy|Settings)/ })).toHaveCount(0);
    await page.getByRole('button', { name: 'container', exact: true }).focus();
    await expect(
      page.getByRole('tooltip').filter({ hasText: 'makes from an image' }),
    ).toBeVisible();
  });
}

test('every lesson can be read to the end without JavaScript', async ({ page }) => {
  for (const path of LESSON_PATHS) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 2, name: 'The idea' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Remember' })).toBeVisible();
  }
});

test('the lists can be read without JavaScript', async ({ page }) => {
  await page.goto('/curriculum');
  await expect(page.getByRole('link', { name: 'Your first container' })).toBeVisible();
  await page.goto('/commands');
  await expect(page.getByRole('heading', { name: 'docker run', exact: true })).toBeVisible();
  await page.goto('/glossary');
  await expect(page.getByRole('term').filter({ hasText: 'Docker Hub' })).toBeVisible();
});
