import { expect, test } from '@playwright/test';
import { LessonPage } from './lesson-page';

test('a scene is loaded only when the lesson opens with it or its tab is pressed', async ({
  page,
}) => {
  const scenes: string[] = [];
  page.on('request', (request) => {
    const name = /\/([a-z]+)-scene\.[^/]+\.js$/.exec(request.url())?.[1];
    if (name !== undefined) {
      scenes.push(name);
    }
  });
  const lesson = new LessonPage(page);
  await lesson.open();
  await page.waitForLoadState('networkidle');
  expect(scenes).toEqual(['overview']);

  await page.getByRole('button', { name: /^Layers/ }).click();
  await expect(page.getByRole('img', { name: 'No image yet' })).toBeVisible();
  expect(scenes).toEqual(['overview', 'layers']);
});
