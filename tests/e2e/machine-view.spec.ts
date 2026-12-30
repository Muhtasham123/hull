import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { MachinePage } from './machine-page';
import { HOST_PROMPT, ShellPage } from './shell-page';

let shell: ShellPage;
let machine: MachinePage;

test.beforeEach(async ({ page }) => {
  test.slow();
  shell = new ShellPage(page);
  machine = new MachinePage(page);
  await shell.open();
});

test('plays docker run from start to finish and ends with what docker ps lists', async () => {
  await shell.type('docker run -d -p 8080:80 nginx\n');
  await expect(machine.position).toHaveText(/^Step [1-9] of \d+$/);
  // The container must not be in the picture before Docker has made it.
  await expect(machine.objects.getByRole('button', { name: /^container / })).toHaveCount(0);
  await shell.waitForPrompt();
  await machine.waitUntilStill();
  await expect(machine.position).toHaveText(/^Step (\d+) of \1$/);
  await expect(machine.image('nginx', 'latest')).toBeVisible();

  await shell.clear();
  const screen = await shell.run('docker ps --format "table {{.Names}}\\t{{.Ports}}"');
  // The typed line may need two rows, so the table is found by its header.
  const headerIndex = screen.findIndex((row) => /^NAMES +PORTS$/.test(row));
  expect(headerIndex).toBeGreaterThan(0);
  const [name = '', ports] = (screen[headerIndex + 1] ?? '').split(/ {2,}/);
  expect(ports).toContain('0.0.0.0:8080->80/tcp');
  const container = machine.container(name);
  await expect(container).toHaveAccessibleName(/running.*8080:80/);
  await expect(machine.objects.getByRole('button', { name: /^container / })).toHaveCount(1);
});

test('outlines the container that holds a port that is taken', async ({ page }) => {
  await shell.run('docker run -d --name web -p 8080:80 nginx');
  await shell.type('docker run -d --name second -p 8080:80 nginx\n');
  // The outline is there for a moment only, so both are measured in the page, at once.
  const distance = await page.waitForFunction(() => {
    const outline = document.querySelector('path[data-highlight].stroke-error');
    const web = document.querySelector('button[aria-label^="container web,"]');
    if (outline === null || web === null) {
      return null;
    }
    // Browsers disagree on whether the thickness of a line counts, so the centres are compared.
    const findCentre = (element: Element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    };
    const [one, other] = [findCentre(outline), findCentre(web)];
    return { pixels: Math.hypot(one.x - other.x, one.y - other.y) };
  });
  expect((await distance.jsonValue())?.pixels).toBeLessThan(8);

  await shell.waitForPrompt();
  expect((await shell.readRows()).join('')).toContain('port is already allocated');
  await machine.waitUntilStill();
  await expect(machine.container('web')).toHaveAccessibleName(/running/);
  await expect(machine.container('second')).toHaveAccessibleName(/created/);
});

test('shows a container that stops and one that is removed', async () => {
  await shell.run('docker run -d --name web nginx:alpine');
  await expect(machine.container('web')).toHaveAccessibleName(/running/);
  await shell.run('docker stop web');
  await machine.waitUntilStill();
  await expect(machine.container('web')).toHaveAccessibleName(/exited/);
  await shell.run('docker rm web');
  await machine.waitUntilStill();
  await expect(machine.container('web')).toHaveCount(0);
  await expect(machine.image('nginx', 'alpine')).toBeVisible();
});

test('pauses a command, continues it, and looks back without changing the machine', async () => {
  await shell.type('docker pull alpine\n');
  await machine.button('Pause').click();
  const paused = await machine.readStep();
  await shell.waitForText('Using default tag: latest');
  const rows = await shell.readRows();
  await machine.page.waitForTimeout(1500);
  expect(await machine.readStep()).toBe(paused);
  expect(await shell.readRows()).toEqual(rows);

  await machine.button('Next step').click();
  await expect.poll(() => machine.readStep()).toBe(paused + 1);
  await machine.button('Continue').click();
  await shell.waitForPrompt();
  await machine.waitUntilStill();

  const [last, objects, output] = [
    await machine.readStep(),
    await machine.readObjects(),
    await shell.readRows(),
  ];
  await machine.button('Previous step').click();
  await expect(machine.position).toHaveText(`Viewing step ${String(last - 1)} of ${String(last)}`);
  await expect(machine.image('alpine', 'latest')).toHaveCount(0);
  expect(await shell.readRows()).toEqual(output);

  await machine.button('Back to now').click();
  await expect(machine.position).toHaveText(`Step ${String(last)} of ${String(last)}`);
  await expect(machine.button('Back to now')).toHaveCount(0);
  await machine.waitUntilStill();
  expect(await machine.readObjects()).toEqual(objects);

  await shell.input.focus();
  await shell.clear();
  expect((await shell.run('docker images -q')).length).toBe(3);
});

test('replays a command at each speed and never prints it again', async () => {
  await shell.run('docker pull alpine');
  await machine.waitUntilStill();
  const output = await shell.readRows();
  const objects = await machine.readObjects();
  expect(objects).toContainEqual(expect.stringMatching(/^image alpine, latest/));

  const times: number[] = [];
  for (const speed of ['0.5x', '1x', '2x']) {
    await machine.button(speed).click();
    await expect(machine.button(speed)).toHaveAttribute('aria-pressed', 'true');
    const start = Date.now();
    await machine.button('Replay').click();
    await expect(machine.position).toHaveText(/^Replay, step/);
    await expect(machine.position).toHaveText(/^Step (\d+) of \1$/, { timeout: 20_000 });
    times.push(Date.now() - start);
    await machine.waitUntilStill();
    expect(await machine.readObjects()).toEqual(objects);
  }
  const [slow = 0, normal = 0, fast = 0] = times;
  expect(slow).toBeGreaterThan(normal);
  expect(normal).toBeGreaterThan(fast);
  expect(await shell.readRows()).toEqual(output);

  await machine.button('Instant').click();
  await expect(machine.button('Replay needs a slower speed')).toBeVisible();
  await shell.input.focus();
  await shell.run('docker run -d --name web nginx:alpine');
  await expect(machine.motions).toHaveCount(0);
  await expect(machine.container('web')).toHaveAccessibleName(/running/);
});

test('is still correct after Ctrl+C in the middle of a pull', async ({ page }) => {
  await shell.type('docker pull nginx\n');
  await expect(page.locator('[data-travel]').first()).toBeAttached({ timeout: 15_000 });
  await shell.waitForText(/Downloading|Download complete/);
  await page.keyboard.press('Control+c');
  await shell.waitForPrompt(`^C${HOST_PROMPT}`);
  await machine.waitUntilStill();

  await expect(machine.image('nginx', 'latest')).toHaveCount(0);
  await shell.clear();
  expect(await shell.run('docker images -q')).toEqual([
    `${HOST_PROMPT} docker images -q`,
    HOST_PROMPT,
  ]);
  await shell.run('docker pull nginx');
  await machine.waitUntilStill();
  await expect(machine.image('nginx', 'latest')).toBeVisible();
});

test('leaves the keys to the shell while the student types there', async () => {
  await shell.run('docker pull alpine');
  await machine.waitUntilStill();
  await shell.clear();
  expect(await shell.run('echo 1 2 3 0 R r S s')).toContain('1 2 3 0 R r S s');
  await shell.type('1230RrSs  ');
  await expect(machine.button('1x')).toHaveAttribute('aria-pressed', 'true');
  await expect(machine.button('Step mode')).toHaveAttribute('aria-pressed', 'false');
  await expect(machine.button('Back to now')).toHaveCount(0);
});

test('plays one step at a time in step mode', async () => {
  await machine.button('Step mode').click();
  await shell.input.focus();
  await shell.type('docker pull alpine\n');
  await expect(machine.position).toHaveText(/^Step 1 of/);
  await machine.page.waitForTimeout(1500);
  expect(await machine.readStep()).toBe(1);
  await machine.button('Next step').click();
  await expect(machine.position).toHaveText(/^Step 2 of/);
});

test('works with the keyboard alone', async ({ page }) => {
  await shell.run('docker run -d --name web -p 8080:80 nginx:alpine');
  await machine.waitUntilStill();
  // The view comes before the shell, so the way there is backwards.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Shift+Tab');
  const container = machine.container('web');
  for (let presses = 0; presses < 40; presses += 1) {
    if (await container.evaluate((element) => element === document.activeElement)) {
      break;
    }
    await page.keyboard.press('Shift+Tab');
  }
  await expect(container).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Container web' })).toBeVisible();

  await page.keyboard.press('3');
  await expect(machine.button('2x')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(machine.position).toHaveText(/^Viewing step/);
  await page.keyboard.press('ArrowRight');
  await expect(machine.position).toHaveText(/^Step (\d+) of \1$/);
  await page.keyboard.press('r');
  await expect(machine.position).toHaveText(/^Replay, step/);
  await page.keyboard.press('Space');
  await expect(machine.position).toHaveText(/^Viewing step/);
  await page.keyboard.press('s');
  await expect(machine.button('Step mode')).toHaveAttribute('aria-pressed', 'true');
});

test.describe('with less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('shows each step without anything that travels', async ({ page }) => {
    await page.evaluate(() => {
      const seen = { travels: 0 };
      Object.assign(window, { seen });
      new MutationObserver(() => {
        seen.travels += document.querySelectorAll('[data-travel]').length;
      }).observe(document.body, { subtree: true, childList: true });
    });
    await shell.run('docker run -d --name web -p 8080:80 nginx');
    await machine.waitUntilStill();
    expect(
      await page.evaluate(() => (window as unknown as { seen: { travels: number } }).seen.travels),
    ).toBe(0);
    await expect(machine.container('web')).toHaveAccessibleName(/running/);
  });
});

test('has no accessibility problems that axe can find, in both scenes', async ({ page }) => {
  await shell.run('docker run -d --name web -p 8080:80 nginx');
  await machine.waitUntilStill();
  await machine.container('web').click();
  await expect(page.getByRole('heading', { name: 'Container web' })).toBeVisible();
  for (const scene of ['Overview', 'Layers']) {
    await machine.button(scene).click();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations.map(({ id, nodes }) => ({ id, nodes: nodes.map((each) => each.html) })),
    ).toEqual([]);
  }
});

for (const width of [320, 1023, 1024, 1440]) {
  test(`fits a page of ${String(width)} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await shell.run('docker run -d --name web -p 8080:80 nginx:alpine');
    const widths = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    expect(widths).toEqual([width, width]);

    if (width < 1024) {
      await expect(machine.container('web')).not.toBeVisible();
      await page
        .getByRole('group', { name: 'View' })
        .getByRole('button', { name: /^Machine/ })
        .click();
      // The picture keeps most of a phone, and nothing empty takes room from it.
      await expect(page.getByText('Select an object in the picture')).toHaveCount(0);
    }
    await machine.container('web').click();
    const inspector = page.getByRole('heading', { name: 'Container web' }).locator('../../..');
    expect(await inspector.evaluate((part) => part.scrollWidth - part.clientWidth)).toBe(0);
  });
}
