import { expect, test } from '@playwright/test';
import { expectAllDone, finishOnPhone, KEYBOARD, MOUSE, walkThrough } from './lesson-walk';
import type { LessonWalk } from './lesson-walk';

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

for (const [name, hands] of [
  ['the mouse', MOUSE],
  ['only the keyboard', KEYBOARD],
] as const) {
  test(`goes through all lessons in order with ${name}`, async ({ page }) => {
    // Every command plays at its normal speed, as for a student.
    test.setTimeout(600_000);
    await page.goto('/');
    await hands.press(page.getByRole('link', { name: 'Start with the first lesson' }));
    await walkThrough(page, LESSONS, hands);
    await expectAllDone(page, LESSONS);
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const walk of LESSONS.slice(2)) {
    test(`finishes ${walk.name}`, async ({ page }) => {
      test.slow();
      await finishOnPhone(page, `/learn/foundations/${walk.name}`, walk);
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
