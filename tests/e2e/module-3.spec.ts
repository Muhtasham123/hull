import { expect, test } from '@playwright/test';
import { LessonPage } from './lesson-page';
import { expectAllDone, finishOnPhone, KEYBOARD, MOUSE, walkThrough } from './lesson-walk';
import type { LessonWalk } from './lesson-walk';

const LESSONS: readonly LessonWalk[] = [
  {
    name: 'lifecycle',
    title: 'The life of a container',
    commands: [
      'docker create --name web nginx:alpine',
      'docker ps -a',
      'docker start web',
      'docker ps',
      'docker stop web',
      'docker ps',
      'docker ps -a',
      "docker run --name memory alpine sh -c 'ls /note.txt; touch /note.txt'",
      'docker start -a memory',
      'docker rm memory',
      'docker start web',
      'docker rm web',
      'docker stop web',
      'docker rm web',
    ],
    labLines: [
      'docker create --name box nginx:alpine',
      'docker start box',
      'docker stop box',
      'docker rm box',
    ],
  },
  {
    name: 'detached',
    title: 'Foreground and background',
    commands: [
      'docker run --name front nginx:alpine',
      'docker ps -a',
      'docker run -d --name back nginx:alpine',
      'docker ps',
      'docker run --name talk ubuntu echo done',
      'docker run -d ubuntu',
      'docker ps',
      'docker ps -a',
    ],
    labLines: [
      'docker run -d --name site nginx:alpine',
      'docker run -d --name site2 nginx:alpine',
      'docker run -d --name helper ubuntu sleep 600',
    ],
  },
  {
    name: 'logs',
    title: 'Reading logs',
    commands: [
      "docker run -d --name clock alpine sh -c 'while true; do echo tick; sleep 1; done'",
      'docker logs clock',
      'docker logs --tail 3 clock',
      'docker logs -t --tail 2 clock',
      'docker logs -f --tail 3 clock',
      'docker ps',
      'docker stop clock',
      'docker logs --tail 2 clock',
      'docker rm clock',
      'docker logs clock',
    ],
    labLines: [
      'docker ps -a',
      'docker logs report',
      'echo prices.txt > missing.txt',
      'docker rm report',
    ],
  },
  {
    name: 'ports',
    title: 'Publishing ports',
    commands: [
      'docker run -d --name web nginx:alpine',
      'curl localhost:80',
      'docker rm -f web',
      'docker run -d --name web -p 9000:80 nginx:alpine',
      'curl localhost:9000',
      'docker port web',
      'docker ps',
      'docker start blog',
      'docker run -d --name swapped -p 80:9001 nginx:alpine',
      'curl localhost:9001',
      'curl localhost:80',
    ],
    labLines: [
      'curl localhost:8080',
      'docker rm blog',
      'docker run -d --name blog -p 8081:80 nginx:alpine',
      'curl localhost:8081',
    ],
  },
  {
    name: 'exec',
    title: 'Going inside',
    commands: [
      'docker exec web ls /usr/share/nginx/html',
      'docker exec -it web sh',
      'hostname',
      'ps',
      'exit',
      'docker ps',
      'docker run -it --name trial alpine',
      'exit',
      'docker ps -a',
      'docker exec -it web bash',
    ],
    labLines: [
      'docker exec -it web sh',
      "echo 'My page' > /usr/share/nginx/html/index.html",
      'exit',
      'curl localhost:8080',
      'docker run -it --name test alpine',
      'exit',
    ],
  },
];

for (const [name, hands] of [
  ['the mouse', MOUSE],
  ['only the keyboard', KEYBOARD],
] as const) {
  test(`goes through lessons 1 to 5 in order with ${name}`, async ({ page }) => {
    // Every command plays at its normal speed, as for a student.
    test.setTimeout(900_000);
    await page.goto('/learn/containers/lifecycle');
    await walkThrough(page, LESSONS, hands);
    await expectAllDone(page, LESSONS);
  });
}

test('the picture of the ports lesson shows the doors, and which port nobody waits on', async ({
  page,
}) => {
  await page.goto('/learn/containers/ports');
  const lesson = new LessonPage(page);
  await lesson.shell.waitForPrompt();
  const { objects } = lesson.machine;
  await expect(objects.getByRole('button', { name: 'published port 8080' })).toBeAttached();
  await expect(objects.getByRole('button', { name: /^container blog, created/ })).toBeAttached();

  await lesson.shell.input.focus();
  await lesson.shell.run('docker run -d --name swapped -p 80:9001 nginx:alpine');
  await expect(
    objects.getByRole('button', { name: 'published port 80', exact: true }),
  ).toBeAttached();
  await expect(
    objects.getByRole('button', { name: 'port in the container 9001, closed' }),
  ).toBeAttached();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('shows every command to its end', async ({ page }) => {
    for (const { name } of LESSONS) {
      await page.goto(`/learn/containers/${name}`);
      const commands = page.locator('.command-block pre');
      await expect(commands.first()).toBeVisible();
      const cutOff = await commands.evaluateAll((blocks) =>
        blocks
          .filter((block) => block.scrollWidth > block.clientWidth)
          .map((block) => block.textContent),
      );
      expect(cutOff).toEqual([]);
    }
  });

  test('breaks no word inside code, and starts no row with a comma or full stop', async ({
    page,
  }) => {
    for (const { name } of LESSONS) {
      await page.goto(`/learn/containers/${name}`);
      const codes = page.locator('.prose :not(pre) > code');
      await expect(codes.first()).toBeVisible();
      const badlyBroken = await codes.evaluateAll((elements) => {
        const rowsOf = (node: Node, start: number, end: number): DOMRect[] => {
          const range = document.createRange();
          range.setStart(node, start);
          range.setEnd(node, end);
          return [...range.getClientRects()];
        };
        return elements
          .filter((code) => {
            const text = code.firstChild;
            if (!(text instanceof Text)) return false;
            const rows = rowsOf(text, 0, text.length);
            const isBrokenWord = !text.data.includes(' ') && rows.length > 1;

            const after = code.nextSibling;
            if (!(after instanceof Text) || !/^[,.;:?!]/.test(after.data)) return isBrokenWord;
            const lastRow = rows.at(-1);
            const mark = rowsOf(after, 0, 1)[0];
            const isMarkAlone = !!lastRow && !!mark && mark.top >= lastRow.bottom;
            return isBrokenWord || isMarkAlone;
          })
          .map((code) => code.textContent);
      });
      expect(badlyBroken, name).toEqual([]);
    }
  });

  for (const walk of LESSONS) {
    test(`finishes ${walk.name}`, async ({ page }) => {
      test.slow();
      await finishOnPhone(page, `/learn/containers/${walk.name}`, walk);
    });
  }
});
