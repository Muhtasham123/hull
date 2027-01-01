import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { LESSON_PATHS, LessonPage } from './lesson-page';

const PAGES = [
  '/',
  '/curriculum',
  ...LESSON_PATHS,
  '/playground',
  '/commands',
  '/glossary',
  '/about',
  '/no-such-page',
];
const RULES = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function findProblems(page: Page): Promise<unknown[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
  return violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ html }) => html) }));
}

for (const width of [1440, 360]) {
  for (const path of PAGES) {
    test(`${path} at ${String(width)} has no problems that axe can find`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      if (['/', ...LESSON_PATHS, '/playground'].includes(path)) {
        // The shell loads after the page, and a busy computer needs more than five seconds for it.
        await expect(page.locator('.xterm-screen')).toBeAttached({ timeout: 20_000 });
      }
      expect(await findProblems(page)).toEqual([]);
      // Nothing makes the page wider than the screen.
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
}

test('the lesson with open tasks, a definition and the settings has no problems', async ({
  page,
}) => {
  test.slow();
  await new LessonPage(page).open();
  await page.getByRole('button', { name: 'Hint', exact: true }).click();
  await page.getByRole('button', { name: 'image', exact: true }).focus();
  await expect(page.getByRole('tooltip').filter({ hasText: 'package' }).first()).toBeVisible();
  expect(await findProblems(page)).toEqual([]);
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await findProblems(page)).toEqual([]);
});
