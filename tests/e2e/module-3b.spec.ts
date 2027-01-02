import { expect, test } from '@playwright/test';
import { LessonPage } from './lesson-page';
import { expectAllDone, finishOnPhone, KEYBOARD, MOUSE, walkThrough } from './lesson-walk';
import type { LessonWalk } from './lesson-walk';
import { expectWholeCommands, expectWholeWords } from './phone-text';

const LESSONS: readonly LessonWalk[] = [
  {
    name: 'environment',
    title: 'Settings through variables',
    commands: [
      'docker run --rm alpine env',
      'docker run --rm -e COLOR=blue alpine env',
      'docker run -d --name paint -e COLOR=blue alpine sleep 600',
      'docker exec paint printenv COLOR',
      'docker rm -f paint',
      'docker run -d --name paint -e COLOR=green alpine sleep 600',
      'docker exec paint printenv COLOR',
      "echo 'COLOR=yellow' > paint.env",
      "echo 'SIZE=large' >> paint.env",
      'docker run --rm --env-file paint.env alpine env',
      'docker run --rm --env-file paint.env -e COLOR=red alpine env',
      'docker inspect paint | grep COLOR',
      'docker run --name db postgres:17-alpine',
      'docker rm db',
      'docker run -d --name db -e POSTGRES_PASSWORD=secret postgres:17-alpine',
    ],
    labLines: [
      'docker logs store',
      'docker rm store',
      'docker run -d --name store -e POSTGRES_PASSWORD=secret postgres:17-alpine',
      'cat site.env',
      'docker run -d --name site --env-file site.env -e COLOR=red nginx:alpine',
    ],
  },
  {
    name: 'exit-codes',
    title: 'Exit codes and debugging',
    commands: [
      'docker run -d --name job alpine cat /list.txt',
      'docker ps -a --last 1',
      'docker logs job',
      'docker run -d --name greet alpine ehco hi',
      'docker ps -a --last 1',
      'docker logs greet',
      "docker inspect --format '{{.State.Error}}' greet",
      "docker inspect --format '{{.State.ExitCode}}' greet",
      'docker run -d --name nap alpine sleep 600',
      'docker kill nap',
      'docker ps -a --last 1',
      'docker run --nmae web nginx:alpine',
      'echo $?',
      'docker ps -a --filter name=web',
    ],
    labLines: [
      'docker ps -a',
      'docker logs prices',
      "echo 'prices: missing file' > causes.txt",
      "docker inspect --format '{{.State.Error}}' hello",
      "echo 'hello: mistyped program' >> causes.txt",
      'docker logs --tail 3 shop',
      "echo 'shop: broken configuration' >> causes.txt",
      'docker logs timer',
      "echo 'timer: ended by force' >> causes.txt",
    ],
  },
  {
    name: 'limits-and-restarts',
    title: 'Restarting and limits',
    commands: [
      'docker run -d --name web --memory 64m nginx:alpine',
      'docker run --name big --memory 64m alpine tail /dev/zero',
      'docker stats --no-stream web',
      "docker inspect --format '{{.State.OOMKilled}}' big",
      'docker kill web',
      "docker inspect --format '{{.State.ExitCode}} {{.State.OOMKilled}}' web",
      'docker rm web big',
      "docker run -d --name busy alpine sh -c 'while true; do :; done'",
      "docker run -d --name half --cpus 0.5 alpine sh -c 'while true; do :; done'",
      'docker stats --no-stream',
      'docker rm -f busy half',
      'docker run -d --name try --restart on-failure:3 alpine cat /settings.txt',
      'docker logs try',
      'docker run -d --name keep --restart always nginx:alpine',
      'docker stop keep',
      'docker ps -a --last 1',
      'docker rm try keep',
      "docker run -d --name loop --restart always alpine sh -c 'echo Starting; cat /settings.txt'",
      'docker ps',
      'docker logs --tail 2 loop',
      'docker rm -f loop',
    ],
    labLines: [
      'docker run --name greedy --memory 64m alpine tail /dev/zero',
      "docker inspect --format '{{.State.OOMKilled}}' morning",
      "docker inspect --format '{{.State.OOMKilled}}' evening",
      'echo evening > memory.txt',
      'docker run -d --name site --memory 128m --restart unless-stopped nginx:alpine',
    ],
  },
  {
    name: 'files',
    title: 'Copying and comparing files',
    commands: [
      'docker run -d --name web -p 9000:80 nginx:alpine',
      'docker cp web:/usr/share/nginx/html/index.html .',
      "echo 'Made on my computer' > index.html",
      'docker cp index.html web:/usr/share/nginx/html/index.html',
      'curl localhost:9000',
      'docker diff web',
      'docker diff shop',
      "docker run --name abc alpine sh -c 'touch /new.txt; echo Hello > /etc/motd; rm /etc/issue'",
      'docker diff abc',
      'docker cp abc:/etc/motd .',
      'cat motd',
      'docker cp web:/etc/nginx/default.conf .',
      'docker exec web ls /etc/nginx',
      'docker cp web:/etc/nginx/conf.d/default.conf .',
      'docker cp index.html web:/usr/share/nginx/htlm/index.html',
    ],
    labLines: [
      'docker cp shop:/etc/nginx/conf.d/default.conf shop.conf',
      "echo '<h1>Open today</h1>' > index.html",
      'docker cp index.html shop:/usr/share/nginx/html/index.html',
      'curl localhost:8080',
    ],
  },
];

const PATHS = LESSONS.map(({ name }) => `/learn/containers/${name}`);

for (const [name, hands] of [
  ['the mouse', MOUSE],
  ['only the keyboard', KEYBOARD],
] as const) {
  test(`goes through lessons 6 to 9 in order with ${name}`, async ({ page }) => {
    // Every command plays at its normal speed, as for a student.
    test.setTimeout(900_000);
    await page.goto('/learn/containers/environment');
    await walkThrough(page, LESSONS, hands);
    await expectAllDone(page, LESSONS);
  });
}

test('the memory bar says in words how full it is, also with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/learn/containers/limits-and-restarts');
  const lesson = new LessonPage(page);
  await lesson.shell.waitForPrompt();
  const { objects } = lesson.machine;

  await lesson.shell.input.focus();
  await lesson.shell.run('docker rm evening');
  await lesson.shell.run('docker run -d --name web --memory 64m nginx:alpine');
  await expect(
    objects.getByRole('button', { name: 'memory of web, 3.3MiB / 64MiB' }),
  ).toBeAttached();

  await lesson.shell.run('docker run --name big --memory 64m alpine tail /dev/zero');
  await expect(objects.getByRole('button', { name: 'memory of big, full / 64MiB' })).toBeAttached();
  await expect(
    objects.getByRole('button', { name: /^container big, exited \(137\)/ }),
  ).toBeAttached();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('shows every command to its end', async ({ page }) => {
    await expectWholeCommands(page, PATHS);
  });

  test('breaks no word inside code, and starts no row with a comma or full stop', async ({
    page,
  }) => {
    await expectWholeWords(page, PATHS);
  });

  for (const walk of LESSONS) {
    test(`finishes ${walk.name}`, async ({ page }) => {
      test.slow();
      await finishOnPhone(page, `/learn/containers/${walk.name}`, walk);
    });
  }
});
