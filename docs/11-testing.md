# 11. Testing

What we test, with which tool, and what must pass before release.

## 1. Kinds of tests

| Kind | Tool | Covers | Amount |
|---|---|---|---|
| Engine | Vitest in Node | Commands, parsers, reducers, formatting | Most tests: hundreds, each a few milliseconds |
| Labs | Vitest in Node | Every lab can be solved | One per lab |
| Interface logic | Vitest with jsdom | Stores, playback, scene building, cues, small components | Dozens |
| Full journeys | Playwright | Real browser, real page | About fifteen |
| Accessibility | axe in Playwright | One of each page type | One per page type |

Most of the product's behaviour is in the engine, so most tests are there too.

## 2. Engine tests

Helpers live in `src/engine/testing/`:

| Helper | Does |
|---|---|
| `runLines(machine, lines)` | Plans and applies several lines, returns the final machine and printed text |
| `machineWith({ images, containers })` | A machine that already has things |
| `assertMachineIsValid(machine)` | Checks the rules in [08-simulator-spec.md](08-simulator-spec.md#rules-the-machine-always-obeys). `runLines` calls it after every step. |

**Always the same time.** Use a fixed `NOW_MS`. Never `Date.now()`.

**What each command test covers**

1. Output and exit code for the normal case
2. The change in the machine
3. Each error, with exact text
4. Aliases give the same plan
5. The given machine did not change

**Comparing with real Docker.** Write expected text by hand from [real-output](real-output/README.md), and replace IDs and times with the values the test produces. Avoid large automatic snapshots: people accept them without reading.

**Shell language cases to include:** nested quotes, `$VAR` in double and single quotes, `$(...)` inside quotes, `a && b || c`, a pipe after a failing command, `>` with no command, an unclosed quote, extra spaces, and pasted text with several lines or a trailing `\`.

## 3. Lab tests

```ts title="src/labs/solve-lab.ts"
import { applyEvents, planLine } from '@/engine';
import { findDoneTasks } from './find-done-tasks';
import type { CommandRecord, LabDefinition } from './lab-types';

/**
 * Runs lines in a lab as the page does, and returns the IDs of the tasks that were done
 * after any step. Without lines it runs the lab's own solution.
 */
export function solveLab(
  lab: LabDefinition,
  nowMs: number,
  lines: readonly string[] = lab.solution,
): Set<string> {
  const startingMachine = lab.createStartingMachine(nowMs);
  const history: CommandRecord[] = [];
  const doneTaskIds = new Set<string>();
  let machine = startingMachine;
  let currentMs = nowMs;

  function noteDoneTasks(): void {
    for (const taskId of findDoneTasks(lab, { machine, startingMachine, history })) {
      doneTaskIds.add(taskId);
    }
  }

  for (const line of lines) {
    const isOnHost = machine.sessions.length === 1;
    const plan = planLine(line, machine, currentMs);
    for (const step of plan.steps) {
      machine = applyEvents(machine, step.events);
      currentMs += step.durationMs;
      noteDoneTasks();
    }
    history.push({ line, exitCode: plan.exitCode, isOnHost });
    noteDoneTasks();
  }
  return doneTaskIds;
}
```

For each lab, check that **no task is done at the start** and that **every task is done at the end**. Where a task has another common route, add a second test for it.

## 4. Interface tests

- **Playback:** use fake timers. Check that steps apply in order, Ctrl+C drops the rest, looking back leaves the machine alone, and instant speed reaches the same end state as normal speed.
- **Scenes:** check nodes and relations, not exact coordinates. Do check that nodes do not overlap and that an object keeps its place when another is removed.
- **Cues:** every event type has an entry; TypeScript already forces this.
- **Components:** find things the way a person does, by role and name. Do not test class names.
- xterm.js needs a real browser, so test the line editor as plain logic, and the terminal itself in Playwright.

## 5. Full journeys

1. Home page to first container
2. Click a command in the lesson, press Enter, see output, see the container in the machine view
3. A port conflict shows the error and the hint
4. Step mode: next, back, and "Back to now"
5. Ctrl+C stops a foreground nginx
6. Finish a lab, reload, still finished
7. Reset a lab
8. Edit a Dockerfile, build twice, second build is cached (phase 5)
9. Compose up and down (phase 8)
10. The lesson text is readable with JavaScript off
11. Reduced motion: all steps still shown
12. Storage blocked: the site works and says it will not save
13. No requests leave the page while using the shell
14. Search finds a lesson (phase 10)
15. Export and import progress (phase 10)
16. Module 1: all lessons in order, once with the mouse and once with only the keyboard, and each lab on a phone
17. Module 2: the same as journey 16. In a small window, a shared layer and a new container show without scrolling
18. Module 3, lessons 1 to 5: the same as journey 16. Ctrl+C is pressed with the keys, and on a phone with the button
19. Module 3, lessons 6 to 9: the same as journey 16. With reduced motion, the memory bar says in words that it is full

```ts title="tests/e2e/accessibility.spec.ts"
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { LESSON_PATHS } from './lesson-page';

const PAGES = [
  '/',
  '/curriculum',
  ...LESSON_PATHS,
  '/playground',
  '/commands',
];

for (const path of PAGES) {
  test(`${path} has no accessibility problems that axe can find`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();

    expect(results.violations).toEqual([]);
  });
}
```

## 6. Checks by hand

Automatic tools find only some problems. Before each release:

- [ ] Complete one lesson using only the keyboard
- [ ] Complete one lesson with a screen reader: NVDA on Windows or VoiceOver on Mac
- [ ] Use the site at 200% zoom
- [ ] Look at every scene in grayscale
- [ ] Open a lesson on a real phone
- [ ] Compare ten random commands with real Docker

## 7. When tests run

| When | What |
|---|---|
| While working | `npm run test:watch` |
| Before each push | `npm run verify` |
| On every pull request and on `main` | `verify`, and next to it Playwright on Chromium in parts that run side by side: one for each module, and one for all other pages. Each should take less than half of its 20 minutes ([12-deployment.md](12-deployment.md#4-automatic-checks)) |
| Before a release | Everything, in all three browsers, plus the checks by hand |
