import { expect, test } from '@playwright/test';
import { LessonPage } from './lesson-page';
import {
  ANY_PROMPT,
  expectAllDone,
  finishOnPhone,
  KEYBOARD,
  MOUSE,
  walkThrough,
} from './lesson-walk';
import type { LessonWalk } from './lesson-walk';

const LESSONS: readonly LessonWalk[] = [
  {
    name: 'image-vs-container',
    title: 'Images and containers',
    commands: [
      'docker pull alpine',
      'docker run --name first alpine touch /note.txt',
      'docker run --name second alpine ls /note.txt',
      'docker ps -a',
      'docker run alpine',
      'docker run --name first alpine',
    ],
    labLines: ['docker run --name third alpine', 'docker run alpine touch /lab.txt'],
  },
  {
    name: 'layers',
    title: 'Layers',
    commands: [
      'docker pull alpine:3.24',
      'docker pull nginx:alpine',
      'docker history alpine:3.24',
      'docker history nginx:alpine',
      'docker run --name sheet alpine:3.24 touch /note.txt',
      'docker history nginx',
    ],
    labLines: ['docker pull nginx', 'docker pull redis'],
  },
  {
    name: 'listing',
    title: 'Listing and reading images',
    commands: [
      'docker pull redis:alpine',
      'docker run hello-world',
      'docker images',
      'docker inspect redis:alpine',
      'docker inspect redis:alpine | grep tcp',
      'docker inspect nginx',
    ],
    labLines: [
      'docker pull nginx:alpine',
      'docker inspect nginx:alpine | grep tcp',
      'echo 80 > port.txt',
    ],
  },
  {
    name: 'tags-and-digests',
    title: 'Names, tags and digests',
    commands: [
      'docker pull alpine:3.24',
      'docker tag alpine:3.24 base:stable',
      'docker images',
      'docker pull alpine',
      'docker tag alpine base:stable',
      'docker images',
      'docker pull alpine:3.42',
    ],
    labLines: [
      'docker pull nginx:alpine',
      'docker tag nginx:alpine my-web:v1',
      'docker pull nginx',
      'docker tag nginx my-web:v1',
    ],
  },
  {
    name: 'cleanup',
    title: 'Cleaning up images',
    commands: [
      'docker system df',
      'docker rmi hello-world',
      'docker tag busybox tool:1',
      'docker rmi tool:1',
      'docker images -a',
      'docker image prune',
      'docker run --name trial busybox',
      'docker rmi busybox',
      'docker rm trial',
      'docker rmi busybox',
    ],
    labLines: ['docker ps -a', 'docker rm old-site', 'docker rmi nginx:alpine'],
  },
];

for (const [name, hands] of [
  ['the mouse', MOUSE],
  ['only the keyboard', KEYBOARD],
] as const) {
  test(`goes through all lessons in order with ${name}`, async ({ page }) => {
    // Every command plays at its normal speed, as for a student.
    test.setTimeout(600_000);
    await page.goto('/learn/images/image-vs-container');
    await walkThrough(page, LESSONS, hands);
    await expectAllDone(page, LESSONS);
  });
}

test('shows the shared layer and a new container without scrolling in a small window', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/learn/images/layers');
  const lesson = new LessonPage(page);
  await lesson.shell.waitForPrompt();
  await lesson.shell.input.focus();
  await lesson.shell.run('docker pull alpine:3.24', ANY_PROMPT);
  await lesson.shell.run('docker pull nginx:alpine', ANY_PROMPT);
  await expect(
    lesson.machine.objects.getByRole('button', { name: /shared, 9\.09MB/ }),
  ).toBeInViewport({
    ratio: 0.95,
  });

  await lesson.shell.run('docker run --name sheet alpine:3.24 touch /note.txt', ANY_PROMPT);
  await expect(lesson.machine.container('sheet')).toBeInViewport({ ratio: 0.95 });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const walk of LESSONS) {
    test(`finishes ${walk.name}`, async ({ page }) => {
      test.slow();
      await finishOnPhone(page, `/learn/images/${walk.name}`, walk);
    });
  }
});
