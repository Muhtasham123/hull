# 06. Coding instructions

How code is written in this project. The goal is code that a person who has never seen it can read, change and trust. **Longer code is fine. Unclear code is not.**

## 1. The four tests

Before finishing any change, ask:

1. **Readable.** Can someone follow it from top to bottom without jumping around?
2. **Understandable.** Do the names say what things are, without needing a comment?
3. **Re-engineerable.** Could this file be rewritten tomorrow without touching others?
4. **Maintainable.** If Docker changes this output next year, is there one obvious place to edit?

If two rules below disagree, choose what makes these four true.

## 2. Naming

| Thing | Rule | Good | Bad |
|---|---|---|---|
| Functions | Verb first | `findContainerByName` | `container`, `doFind` |
| Yes/no values | `is`, `has`, `can`, `should` | `isDetached` | `detached`, `flag` |
| Numbers with a unit | Unit at the end | `durationMs`, `sizeBytes`, `atMs` | `duration`, `size` |
| Lists | Plural | `runningContainers` | `containerList`, `arr` |
| Event handlers | `handle...` inside, `on...` as a prop | `handleReset`, `onReset` | `click` |
| Types | Noun, no prefix | `Container` | `IContainer`, `ContainerType` |
| Fixed values | Capitals | `MAX_VISIBLE_CONTAINERS` | `12` in the middle of code |

- Write words in full: `container`, not `ctr`; `index`, not `idx`. Allowed short forms: `id`, `ip`, `url`, `env`, `cmd` where Docker uses it.
- Use Docker's own words: image, layer, tag, digest, endpoint, mount. The code and the lessons must use the same names.

## 3. Functions and files

- A function does one job. Aim for under 40 lines. A list of simple cases or steps may be longer.
- Handle problems first and return early. Avoid nesting deeper than three levels.
- At most three parameters. With more, use one object with named fields.
- Never pass a bare `true` or `false`. Write `{ isForced: true }`.
- Aim for files under 300 lines. A long data file, such as a list of events, is fine.
- Order in a file: imports, types, constants, the main export, then the helpers in the order they are used.
- Repeat yourself twice before making something shared. Two similar commands may stay separate; three usually show what is really common.

**Prefer plain steps to clever ones.**

```ts
// Avoid: correct, but everybody has to stop and work it out
const names = Object.values(m.containers).reduce<string[]>(
  (a, c) => (c.status === 'running' && !c.isAutoRemoved ? [...a, c.name] : a), []);

// Prefer
const runningContainers = Object.values(machine.containers).filter(
  (container) => container.status === 'running',
);
const keptContainers = runningContainers.filter((container) => !container.isAutoRemoved);
const names = keptContainers.map((container) => container.name);
```

## 4. TypeScript

- The strictest settings are on. Do not loosen them.
- No `any`. Use `unknown` and check it. No `!` to silence a possible `undefined`: handle it.
- `as` is allowed only right after checking data from outside, with a comment.
- Describe alternatives as a union with a `kind` or `type` field, not as many optional fields.
- In a `switch` over a union, list every case. Then a new case shows up as a compile error wherever it is missing.
- Use `null` for "deliberately nothing" in stored data. Use optional fields only for options a caller may leave out.
- Write return types on exported functions.
- Use `import type` for types. Named exports only, except where a tool needs a default, such as config files.
- No enums, namespaces or decorators.

## 5. Comments

- Explain **why**, not what. If a comment repeats the code, delete it.
- Every exported function in the engine gets one or two sentences: what it returns, and anything surprising.
- When you copy an odd Docker behaviour, say that it is on purpose: `// Docker leaves the container in Created state when the port is taken.`
- No commented-out code. No `TODO` without a matching line in [13-build-plan.md](13-build-plan.md).

## 6. Engine rules

1. **Pure.** No clock, no randomness, no browser, no network, no `async`. Time comes from `nowMs`, IDs from `createId`.
2. **Never change the input.** Only `applyEvent` produces a new machine, with Immer.
3. **Handlers return plans.** They never print and never touch the machine.
4. **Every step leaves a valid machine**, because the student may stop there.
5. **Student mistakes are results, bugs are exceptions.** A wrong name returns `builder.fail(...)`. An impossible situation throws an `Error` that says what was expected.
6. **Text for students** (narration and hints) stays in the command's file, next to the step it describes.
7. **Copy Docker's text exactly.** Look in [real-output](real-output/README.md) first. Never invent an error message.
8. **Never fake success.** An unsupported option gives the "not supported" message.

## 7. React rules

- Function components, one main component per file, props type above it named `<Component>Props`.
- A component either **gets data** or **draws data**. Drawing components take plain props and are easy to test.
- Move logic out of components into plain functions or a named hook such as `useTerminalSession`.
- Read the store with a small selector: `useWorkspaceStore((state) => state.speed)`. Never select the whole store.
- Work out values while rendering. Do not copy props or store values into `useState`.
- `useEffect` is only for things outside React: xterm, observers, timers, key listeners. Always clean up.
- Do not add `useMemo` or `useCallback` unless a measurement shows a need. Exception: machine view nodes use `React.memo`.
- No `dangerouslySetInnerHTML`.
- Real elements first: `button`, `a`, `ul`, `dialog`. A clickable `div` is a bug.

## 8. Astro and content rules

- Pages and theory are Astro. React is only for parts that need interaction.
- There is exactly one workspace island on a page. Do not turn small things into islands.
- `client:only="react"` for the workspace, with a placeholder of the same size.
- Text for students lives in content files, not in components.

## 9. Styling rules

- Use Tailwind classes based on the tokens in [05-theme.md](05-theme.md). No raw color, no arbitrary value such as `text-[13px]` when a token exists.
- When a class list passes about ten items or repeats, make a component. Do not use `@apply`.
- `clsx` for conditions. Never build class names from pieces, because Tailwind cannot see them: write `isActive ? 'text-accent' : 'text-muted'`, not `` `text-${color}` ``.

## 10. Accessibility rules

- Everything works by keyboard. In the shell, Tab completes; pressing Escape and then Tab leaves the shell, and the panel says so.
- Every control has a visible or hidden name. Icons beside text are hidden from screen readers.
- Status messages use `aria-live="polite"`.
- Never remove the focus ring.

## 11. Tests

Write the test together with the code, not later. Details are in [11-testing.md](11-testing.md). As a minimum, each command has tests for: the normal case, each error it can give, its effect on the machine, and unchanged input.

Fix a failing test by fixing the code. Change the test only when the requirement changed or the real Docker output shows the test was wrong, and say so.

## 12. Git

- Never work directly on `main`. One branch per task, such as `phase-3/overview-scene`.
- Small commits that each do one thing. `npm run verify` passes before every push.
- Message format: `type(area): what changed`, for example `feat(engine): add docker network connect`.

Setup, daily steps, message types and how to undo mistakes are in [15-git-workflow.md](15-git-workflow.md).

## 13. Definition of done

- [ ] `npm run verify` passes, with no rule switched off to get there
- [ ] New behaviour has tests
- [ ] It works by keyboard, with reduced motion, and at 1024 px width
- [ ] Output was compared with real Docker
- [ ] Documents are updated if a decision, folder or type changed
- [ ] No leftover logging, dead code or unused exports

**Turning off a lint rule** is allowed on one line, with a comment that explains why.
