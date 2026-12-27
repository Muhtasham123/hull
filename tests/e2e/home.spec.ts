import { expect, test } from '@playwright/test';

test('the home page names the site and lists the nine modules', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/^HULL/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(
    page.getByRole('region', { name: /nine modules/i }).getByRole('listitem'),
  ).toHaveCount(9);
});

test('the skip link moves keyboard focus to the main content', async ({ page, browserName }) => {
  // WebKit skips links on Tab, as Safari does by default, and the Windows build
  // offers no key that reaches them. Safari is checked by hand instead.
  test.skip(browserName === 'webkit', 'WebKit does not move keyboard focus to links');

  await page.goto('/');

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});
