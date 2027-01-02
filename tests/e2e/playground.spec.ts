import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { HOST_PROMPT, ShellPage } from './shell-page';

let shell: ShellPage;

test.beforeEach(async ({ page }) => {
  test.slow();
  shell = new ShellPage(page);
  await shell.open();
});

test('pulls nginx, runs it with a port, lists it, stops it and removes it', async () => {
  const pulled = await shell.run('docker pull nginx');
  expect(pulled).toContain('Status: Downloaded newer image for nginx:latest');
  // Each layer keeps one row, however often its progress changed.
  const layers = pulled.filter((row) => /^[0-9a-f]{12}: /.test(row));
  expect(new Set(layers.map((row) => row.slice(0, 12))).size).toBe(layers.length);

  await shell.run('docker run -d --name web -p 8080:80 nginx');
  await shell.clear();
  const listed = await shell.run('docker ps');
  expect(listed.join('')).toMatch(/Up .*0\.0\.0\.0:8080->80\/tcp.*web/);

  await shell.run('docker stop web');
  await shell.clear();
  expect((await shell.run('docker ps -a')).join('')).toContain('Exited (0)');
  await shell.run('docker rm web');
  await shell.clear();
  expect(await shell.run('docker ps -aq')).toEqual([`${HOST_PROMPT} docker ps -aq`, HOST_PROMPT]);
});

test('shows the real error for a port that is taken, and a hint', async () => {
  await shell.run('docker run -d -p 8080:80 nginx');
  await shell.clear();
  const rows = await shell.run('docker run -d -p 8080:80 nginx');
  expect(rows.join('')).toContain('Bind for 0.0.0.0:8080 failed: port is already allocated');
  expect(rows.join('')).toMatch(/hint: .* uses port 8080\. Choose another number/);
});

test('stops nginx in the foreground with Ctrl+C', async ({ page }) => {
  await shell.type('docker run --name web nginx');
  await page.keyboard.press('Enter');
  await shell.waitForText(/start worker process \d+/);
  await page.keyboard.press('Control+c');
  await shell.waitForPrompt();
  await shell.clear();
  expect((await shell.run('docker ps -a')).join('')).toContain('Exited (0)');
});

test('stops nginx with the button too, for a keyboard without Ctrl', async ({ page }) => {
  await shell.type('docker run --name web nginx');
  await page.keyboard.press('Enter');
  await shell.waitForText(/start worker process \d+/);
  await page.getByRole('button', { name: 'Ctrl+C' }).click();
  await shell.waitForPrompt();
  // The shell has the keyboard again.
  await shell.clear();
  expect((await shell.run('docker ps -a')).join('')).toContain('Exited (0)');
});

test('opens a shell inside a container and leaves it again', async () => {
  await shell.run('docker run -it --name box alpine', '/ #');
  expect(await shell.run('cat /etc/hostname', '/ #')).toContainEqual(
    expect.stringMatching(/^[0-9a-f]{12}$/),
  );
  await shell.run('exit');
  await shell.clear();
  expect((await shell.run('docker ps -a')).join('')).toContain('Exited (0)');
});

test('remembers lines, completes words and runs pasted lines', async ({ page }) => {
  await shell.run('echo first');
  await shell.run('echo second');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect.poll(async () => (await shell.readRows()).at(-1)).toBe(`${HOST_PROMPT} echo first`);
  await page.keyboard.press('Control+c');
  await shell.waitForPrompt();

  await shell.type('docker vers');
  await page.keyboard.press('Tab');
  await expect
    .poll(async () => (await shell.readRows()).at(-1))
    .toBe(`${HOST_PROMPT} docker version`);
  await page.keyboard.press('Control+c');
  await shell.clear();

  await shell.paste('mkdir notes\ncd notes\necho hi > a.txt\ncat a.txt');
  await expect
    .poll(() => shell.readRows())
    .toEqual([
      `${HOST_PROMPT} mkdir notes`,
      `${HOST_PROMPT} cd notes`,
      'student@hull:~/notes$ echo hi > a.txt',
      'student@hull:~/notes$ cat a.txt',
    ]);
  await page.keyboard.press('Enter');
  await shell.waitForText(/\nhi\n/);
});

test('can be left with the keyboard', async ({ page }) => {
  await expect(page.getByText('To leave the shell, press')).toBeVisible();
  await expect(shell.input).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(shell.input).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.getByText('Now press Tab to leave the shell.')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(shell.input).not.toBeFocused();
});

test('builds an image from a Dockerfile, runs it, and builds it again from the cache', async () => {
  await shell.run("echo 'FROM alpine' > Dockerfile");
  await shell.run("echo 'RUN echo hello > /note.txt' >> Dockerfile");
  await shell.run('echo \'CMD ["cat", "/note.txt"]\' >> Dockerfile');
  await shell.clear();
  const built = await shell.run('docker build -t note .');
  expect(built.join('')).toMatch(/\[2\/2\] RUN echo hello/);
  expect(built.join('')).not.toContain('CACHED');
  await shell.clear();
  expect(await shell.run('docker run --rm note')).toContain('hello');

  await shell.clear();
  expect((await shell.run('docker build -t note .')).join('')).toContain('CACHED [2/2] RUN');
  await shell.clear();
  expect((await shell.run('docker images')).join('')).toContain('note:latest');
});

test('asks no server for anything while the shell is used', async ({ page }) => {
  await page.waitForLoadState('networkidle');
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));

  await shell.run('docker run hello-world');
  await shell.run('docker images');
  await shell.run('curl localhost:8080');

  expect(requests).toEqual([]);
});

test('has no accessibility problems that axe can find', async ({ page }) => {
  await shell.run('docker run --nme web nginx');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map(({ id, nodes }) => ({ id, nodes: nodes.map((each) => each.html) })),
  ).toEqual([]);
});

test('asks before pruning and takes the answer', async () => {
  await shell.run('docker create --name old alpine');
  await shell.clear();
  await shell.type('docker container prune\n');
  await shell.waitForText(/\[y\/N\]$/);
  const rows = await shell.run('y');
  expect(rows).toContain('Are you sure you want to continue? [y/N] y');
  expect(rows).toContain('Total reclaimed space: 4.096kB');
});

test('keeps docker stats and top going until they are ended', async ({ page }) => {
  await shell.run('docker run -d --name web nginx:alpine');
  await shell.type('docker stats\n');
  // The table is wider than the shell next to the machine view, so its rows can be wrapped.
  await shell.waitForText(/^CONTAINER ID [^]*\n[0-9a-f]{12} +web /);
  await page.keyboard.press('Control+c');
  await shell.waitForPrompt(`^C${HOST_PROMPT}`);

  await shell.type('docker exec -it web top\n');
  await shell.waitForText(/PID {2}PPID USER/);
  await page.keyboard.press('q');
  await shell.waitForPrompt();
});

test('draws a long line again when the window changes its size', async ({ page }) => {
  const line = 'docker run -d --name web -p 8080:80 -e MODE=production nginx:alpine';
  await shell.type(line);
  await page.setViewportSize({ width: 420, height: 700 });
  await expect
    .poll(async () => (await shell.readRows()).length, { timeout: 10_000 })
    .toBeGreaterThan(1);
  await page.keyboard.press('Home');
  await shell.type('echo ');
  await page.keyboard.press('Enter');
  await shell.waitForPrompt();
  expect((await shell.readRows()).join('')).toContain(line);
});
