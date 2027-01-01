import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { LessonPage } from './lesson-page';

/** The names of the scenes that the page asks for, in order. */
function noteLoadedScenes(page: Page): string[] {
  const scenes: string[] = [];
  page.on('request', (request) => {
    const name = /\/([a-z]+)-scene\.[^/]+\.js$/.exec(request.url())?.[1];
    if (name !== undefined) {
      scenes.push(name);
    }
  });
  return scenes;
}

test('a scene is loaded only when the lesson opens with it or its tab is pressed', async ({
  page,
}) => {
  const scenes = noteLoadedScenes(page);
  const lesson = new LessonPage(page);
  await lesson.open();
  await page.waitForLoadState('networkidle');
  expect(scenes).toEqual(['overview']);

  await page.getByRole('button', { name: /^Layers/ }).click();
  await expect(page.getByRole('img', { name: 'No image yet' })).toBeVisible();
  expect(scenes).toEqual(['overview', 'layers']);
});

test('the lesson about ports loads the Network scene and no other', async ({ page }) => {
  const scenes = noteLoadedScenes(page);
  await page.goto('/learn/containers/ports');
  await new LessonPage(page).shell.waitForPrompt();
  await page.waitForLoadState('networkidle');
  expect(scenes).toEqual(['network']);
});
