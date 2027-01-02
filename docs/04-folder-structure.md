# 04. Folder structure

Where every file goes. Create folders when a phase needs them, not all at once.

## 1. Full tree

```text
hull/
├── CLAUDE.md                        Rules Claude Code reads in every session
├── README.md                        Short introduction for people
├── docs/                            These documents
├── .gitignore
├── .gitattributes                   Same line endings on every computer
├── .github/workflows/verify.yml     Automatic checks
├── .devcontainer/devcontainer.json  The computer that GitHub Codespaces starts
├── package.json
├── astro.config.mjs
├── eslint.config.js
├── prettier.config.js
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
│
├── scripts/                         Checks: page sizes, and the parts of the browser tests
│
├── public/
│   ├── _headers                     Response headers for the host
│   ├── favicon.svg
│   └── robots.txt
│
├── src/
│   ├── content.config.ts            Shape of lesson and glossary files
│   │
│   ├── config/
│   │   ├── site.ts                  Site name, address, description
│   │   ├── modules.ts               The nine modules: order, title, summary
│   │   ├── curriculum.ts            Every planned lesson. A test compares it with 10-curriculum.md
│   │   ├── navigation.ts            The menu
│   │   └── terminal-font-size.ts
│   │
│   ├── pages/
│   │   ├── index.astro              Home
│   │   ├── curriculum.astro         All modules and lessons
│   │   ├── learn/[...lesson].astro  One page per lesson
│   │   ├── playground.astro         Empty machine, no tasks
│   │   ├── commands.astro           Command reference, built from the registry
│   │   ├── glossary.astro
│   │   ├── about.astro              What is simulated, legal notice
│   │   └── 404.astro
│   │
│   ├── layouts/
│   │   ├── base-layout.astro        <html>, metadata, fonts
│   │   ├── site-header.astro        Menu, and the button for settings-dialog.astro
│   │   ├── site-footer.astro
│   │   ├── text-layout.astro        Pages that are only text
│   │   └── lesson-layout.astro      Theory beside the workspace
│   │
│   ├── content/
│   │   ├── lessons/
│   │   │   ├── 01-foundations/
│   │   │   │   ├── 01-why-containers.mdx
│   │   │   │   └── ...
│   │   │   └── 09-advanced/
│   │   ├── glossary/
│   │   │   └── image.md             One term per file
│   │   ├── check-lesson.ts          What stops the build when a lesson misses it
│   │   ├── list-lessons.ts          Modules with their written and planned lessons
│   │   └── command-reference.ts     The command list of the simulator, for the page
│   │
│   ├── labs/
│   │   ├── lab-types.ts             LabDefinition, LabTask
│   │   ├── load-lab.ts              Finds and loads a lab by ID
│   │   ├── find-done-tasks.ts
│   │   ├── read-history.ts          For tasks that leave no trace: which commands were typed
│   │   ├── solve-lab.ts             Runs a lab's solution, for tests
│   │   ├── lab-solutions.test.ts    Proves every lab can be solved
│   │   ├── fixtures/                Reusable starting machines
│   │   └── 03-containers/
│   │       └── port-publishing.lab.ts
│   │
│   ├── engine/                      Pure TypeScript simulator
│   │   ├── index.ts                 The only entry point for other layers
│   │   ├── types/
│   │   │   ├── machine.ts           Image, Container, Network, Volume, Machine
│   │   │   ├── events.ts            MachineEvent
│   │   │   ├── plan.ts              ExecutionStep, CommandPlan, OutputLine
│   │   │   └── command.ts           CommandDefinition, CommandContext
│   │   ├── state/
│   │   │   ├── create-machine.ts
│   │   │   ├── apply-event.ts       Sends each event to its reducer
│   │   │   ├── image-events.ts
│   │   │   ├── container-events.ts
│   │   │   ├── network-events.ts
│   │   │   ├── volume-events.ts
│   │   │   └── selectors.ts         Shared questions, such as findContainer
│   │   ├── plan/
│   │   │   ├── plan-builder.ts
│   │   │   ├── plan-line.ts         Plans a full shell line
│   │   │   └── plan-elapsed-time.ts
│   │   ├── shell/
│   │   │   ├── tokenizer.ts
│   │   │   ├── parser.ts
│   │   │   └── expansion.ts
│   │   ├── commands/
│   │   │   ├── registry.ts
│   │   │   ├── option-parser.ts
│   │   │   ├── docker/              cp.ts says what "docker cp" accepts; plan-cp.ts plans it and is loaded on demand
│   │   │   │   ├── container/       run.ts, ps.ts, stop.ts, logs.ts, exec.ts ...
│   │   │   │   ├── image/           pull.ts, ls.ts, build.ts, history.ts ...
│   │   │   │   ├── network/
│   │   │   │   ├── volume/
│   │   │   │   ├── registry/        login.ts, push.ts, search.ts
│   │   │   │   ├── system/          info.ts, version.ts, df.ts, prune.ts
│   │   │   │   └── swarm/
│   │   │   ├── compose/             up.ts, down.ts, ps.ts, logs.ts ...
│   │   │   ├── host/                ls.ts, cat.ts, cd.ts, curl.ts, clear.ts ...
│   │   │   ├── in-container/        ps.ts, ping.ts, apt-get.ts ...
│   │   │   └── text-filters/        grep.ts, head.ts, tail.ts, wc.ts
│   │   ├── dockerfile/              Reads a Dockerfile and .dockerignore
│   │   ├── build/                   docker build: cache keys, stages, steps and the three screens
│   │   ├── app-programs/            Runs small Node.js, Python and Go programs, npm and pip
│   │   ├── compose/                 parse, validate, start-order
│   │   ├── catalogue/               One file per simulated image; packages/ has what apk and apt-get install
│   │   ├── behaviours/              web-server.ts, database.ts, one-shot.ts ...
│   │   ├── data/                    Parts that the browser loads only when a command needs them
│   │   ├── files/                   Simulated file system
│   │   ├── format/                  table.ts, size.ts, age.ts, id.ts
│   │   └── suggest/
│   │
│   ├── stores/
│   │   ├── workspace-store.ts       With playback-state.ts and look-back.ts beside it
│   │   ├── progress-store.ts
│   │   ├── settings-store.ts
│   │   └── saved-labs.ts            Machines kept between visits; machine-schema.ts checks them
│   │
│   ├── features/
│   │   ├── workspace/               Workspace.tsx, and one layout for home and one for lessons and the playground
│   │   ├── playback/                Playback timers, control bar, narration line, shortcuts
│   │   ├── terminal/                xterm setup, line editing, history, completion
│   │   ├── visualizer/
│   │   │   ├── MachineView.tsx      The picture, and ObjectList.tsx: the same objects as words
│   │   │   ├── follow-playback.ts   Turns the shown step into a picture and its motions
│   │   │   ├── scenes/              overview-scene.ts, layers-scene.ts, build-scene.ts ..., load-scene.ts, draw-scene.ts, slots.ts, routes.ts, network-routes.ts
│   │   │   ├── cues/                cues-for-event.ts, schedule-cues.ts, motion-settings.ts, find-scene-with-news.ts
│   │   │   ├── motions/             What travels, fades and is outlined
│   │   │   ├── nodes/               NodeView.tsx draws every kind; node-style.ts has the shapes and colors
│   │   │   ├── inspector/           Details of the selected object
│   │   │   └── testing/             Machines for the tests
│   │   ├── editor/                  Open files, the question before closing, and CodeEditor.tsx, the only file with CodeMirror
│   │   ├── lab/                     Task list, hints, reset
│   │   ├── progress/                Continue button, lesson marks, finishing by reading, notice when nothing is saved, export and import
│   │   └── settings/                Connects the settings dialog to the store
│   │
│   ├── components/                  Small shared pieces with no app knowledge
│   │   ├── ui/                      Panel, Splitter, Button, IconButton, ToggleButton, ChoiceGroup, Badge, Kbd, Tooltip ...
│   │   └── content/                 Callout, CommandBlock, Compare, InlineCode, Output, Term, TryLocally
│   │
│   ├── lib/
│   │   ├── storage.ts               The only file that touches localStorage
│   │   ├── insert-command.ts        Carries a command from the text to the shell
│   │   └── assert-never.ts
│   │
│   └── styles/
│       ├── global.css               Imports, base elements
│       ├── tokens.css               Colors, sizes, fonts
│       └── prose.css                Lesson text
│
└── tests/
    ├── setup-ui.ts
    └── e2e/
        ├── first-container.spec.ts
        ├── module-1.spec.ts         Every lesson of the module, in order
        ├── accessibility.spec.ts
        └── no-javascript.spec.ts
```

## 2. Naming

| Thing | Style | Example |
|---|---|---|
| Folders and most files | kebab-case | `plan-builder.ts` |
| React component files | PascalCase | `ContainerNode.tsx` |
| Astro files | kebab-case | `lesson-layout.astro` |
| Tests | Same name plus `.test`, beside the file | `plan-builder.test.ts` |
| Labs | `<name>.lab.ts` | `port-publishing.lab.ts` |
| Lessons and module folders | Two-digit number, then name | `03-containers/04-ports.mdx` |

Web addresses drop the numbers: `03-containers/04-ports.mdx` becomes `/learn/containers/ports`. Reordering lessons then never breaks a link.

## 3. Placement rules

1. **One command, one file.** `docker network create` is `src/engine/commands/docker/network/create.ts`. Aliases are listed inside the file.
2. **Keep things together by feature.** A hook used only by the terminal lives in `features/terminal`, not in a global `hooks` folder.
3. **Move to `components/` or `lib/` at the second use**, not in advance.
4. **No `utils.ts`, `helpers.ts` or `common.ts`.** Name a file after what it does.
5. **Outside the engine, import from `@/engine`**, never from a file deep inside it. `src/engine/index.ts` lists what is public.
6. **Features do not import each other's inner files.** They share state through the stores. Only `features/workspace` may put several features together.
7. **No index files elsewhere.** They hide where code lives and slow the tools down.

## 4. "Where do I put...?"

| I am adding | It goes in |
|---|---|
| A new Docker command | `src/engine/commands/docker/<group>/<verb>.ts` and a line in `registry.ts` |
| The text of an error | The command's file. If three commands share it, `src/engine/commands/docker/errors.ts` |
| A new kind of machine change | `types/events.ts`, the matching `state/*-events.ts` and `cues-for-event.ts`. TypeScript reports any you forget. |
| A simulated image | `src/engine/catalogue/<image>.ts` |
| A color or size | `src/styles/tokens.css`, never inside a component |
| A lesson picture | Beside the lesson's `.mdx` file |
