# HULL: learn Docker by watching it work

A free static website that teaches Docker. Each lesson has theory, a **simulated** Docker shell, and an animated view of what each command does inside the machine. There is no backend, no database and no login.

## Commands

| Command | Use |
|---|---|
| `npm run dev` | Start the site at http://localhost:4321 |
| `npm run test` | Unit tests |
| `npx vitest run <path>` | One test file |
| `npm run lint`, `npm run typecheck` | Checks |
| `npm run verify` | Everything that must pass before a push |
| `npm run test:e2e` | Browser tests |

## How it works, in five lines

1. `planLine(line, machine, nowMs)` in `src/engine` turns a typed line into a **plan**: ordered steps with events, output, narration and duration. It is pure.
2. Playback applies one step at a time to the machine in the workspace store.
3. The shell prints the step's output. The machine view animates the step's events. Both come from the same step.
4. `applyEvent` is the only code that changes a machine.
5. Labs look at the machine to decide whether a task is done.

## Rules that must never be broken

- `src/engine` imports nothing from React, the browser, stores or features. No clock, no randomness, no `async`.
- Command handlers return plans. They never print and never change the machine.
- After every step the machine is valid, because the student may press Ctrl+C there.
- Docker output is copied from `docs/real-output/`. Never invent output or error text. If it is not there, say so.
- Unsupported commands and options say so. Never fake success.
- Colors, sizes and fonts come from `src/styles/tokens.css`. No rounded corners, shadows or gradients.
- Everything works by keyboard and with reduced motion.
- No new package without an entry in `docs/14-decisions.md`.
- TypeScript stays on 6.0.x for now. The reason is in `docs/02-requirements.md`.
- Never put the word Docker in the product name or domain, and never use Docker's logo.

## Code style

Clear beats short. Full words for names, small functions, early returns, plain steps instead of clever one-liners. Comments say why. No `any`. Write tests together with the code. Full rules: `docs/06-coding-instructions.md`.

## Read before you work

Read only what the task needs.

| Task | Read |
|---|---|
| Any phase of the plan | `docs/13-build-plan.md` |
| A Docker or Compose command | `docs/08-simulator-spec.md`, then the matching file in `docs/real-output/` |
| Machine view or animation | `docs/09-animation-spec.md` |
| Anything visible | `docs/05-theme.md` |
| A lesson or lab | `docs/10-curriculum.md` |
| Where a file goes | `docs/04-folder-structure.md` |
| Structure, state, playback | `docs/03-architecture.md`, diagrams in `docs/07-diagrams.md` |
| Tests | `docs/11-testing.md` |
| Branches, commits, pull requests | `docs/15-git-workflow.md` |
| Packages and config | `docs/02-requirements.md` |
| Scope or priorities | `docs/01-product-spec.md` |

## Way of working

1. Do one phase or task at a time. Do not start later phases early.
2. Run the related tests while working and `npm run verify` at the end. Report the real result.
3. If a document is wrong or two documents disagree, stop and ask. When a decision changes, update the document in the same commit.
4. Tick finished items in `docs/13-build-plan.md`.
5. Work on a branch such as `phase-1/shell-parser`, never on `main`. Commit each finished piece as `type(area): what changed`.
6. Do not push, merge, force push, rewrite history or delete branches unless asked in this session.
