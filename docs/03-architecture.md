# 03. Application architecture

How the parts fit together and why. Diagrams for everything here are in [07-diagrams.md](07-diagrams.md). Exact types are in [08-simulator-spec.md](08-simulator-spec.md).

## 1. The big picture

The product is a static website. Pages are built once, uploaded, and served as files. Everything interactive happens in the student's browser.

There are two worlds on a lesson page:

- **Content** is HTML made by Astro at build time: theory, navigation, glossary. It works without JavaScript.
- **The workspace** is one React application placed on the page: shell, machine view, file editor and lab panel. It loads after the text is readable.

## 2. The one idea everything depends on

**A command is turned into a plan before anything is shown.**

```text
"docker run -d nginx"
        |
        v
   [ simulator ]  works out everything that will happen, instantly, without side effects
        |
        v
   [ plan ]       an ordered list of steps; each step holds
                    - events     what changes in the machine
                    - output     what the shell prints
                    - narration  one plain sentence for the student
                    - duration   how long it takes at normal speed
        |
        v
   [ playback ]   plays one step at a time
        |                     |                       |
        v                     v                       v
  applies events       prints output          animates the same events
  to the machine       in the shell           in the machine view
```

What this gives us:

- **Output and animation cannot disagree.** They are two views of one step.
- **Speed control, step mode and looking back are simple.** They only change how the plan is played.
- **Testing is simple.** A test asks for a plan and checks it. No browser, no waiting.
- **Adding a command is one job.** Write the handler; the shell, animation and labs already understand its events.

## 3. Layers

Each layer may only import from layers below it. ESLint enforces the important ones.

| # | Layer | Folder | Knows about | Must not know about |
|---|---|---|---|---|
| 6 | Pages | `src/pages`, `src/layouts` | Everything below | |
| 5 | Content | `src/content`, `src/labs` | Engine types, workspace component | How the workspace is built |
| 4 | Features | `src/features` | Stores, engine, shared components, and labs only through `labs/load-lab.ts` and `labs/lab-types.ts` | Pages, lesson text |
| 3 | Stores | `src/stores` | Engine | React components |
| 2 | Shared components | `src/components` | Only their own props | Engine, stores, features |
| 1 | Engine | `src/engine` | Nothing but TypeScript, `immer` and `yaml` | React, the browser, the DOM, time, randomness |

**The engine is the heart of the product.** It is a pure library: given a machine and a line of text, it returns a plan. It never reads the clock, never uses `Math.random`, never touches `window`. The current time is passed in, and IDs are derived from a seed. The same input always gives the same result, which is what makes hundreds of commands testable.

## 4. Engine modules

| Module | Folder | Job |
|---|---|---|
| Shell language | `engine/shell` | Splits a line into words and operators, handles quotes, variables, `$(...)`, pipes and redirection |
| Command registry | `engine/commands/registry.ts` | Finds the command for `docker container ls`, `docker ps` and other aliases |
| Option parser | `engine/commands/option-parser.ts` | Reads flags using each command's definition, and produces Docker's exact flag errors |
| Command handlers | `engine/commands/docker`, `compose`, `host`, `in-container` | One file per command. Each returns a plan. |
| Plan builder | `engine/plan` | Helper that handlers use to add steps while seeing the machine as it will be at that point |
| Machine reducer | `engine/state` | Applies one event to the machine. The only place where the machine changes. |
| Dockerfile | `engine/dockerfile` | Parses Dockerfiles, works out cache hits, produces layers |
| Compose | `engine/compose` | Parses and validates Compose files, works out start order |
| Catalogue | `engine/catalogue` | Data for the simulated images in the simulated registry |
| Behaviours | `engine/behaviours` | What the main process of each image does: logs, listening ports, exit codes |
| Formatters | `engine/format` | Tables, sizes, ages, IDs, exactly as Docker prints them |
| Suggestions | `engine/suggest` | Tab completion and "did you mean" |

## 5. The shell session

`planLine` handles a whole line, not just one command.

1. Parse the line. A syntax error becomes a one-step plan that prints a Bash-style error with exit code 2.
2. Take the first command. Expand variables. For each `$(...)`, plan the inner command quietly, keep its events and use its text.
3. Find the handler from the current session: the host shell, or a container's shell after `docker exec -it`.
4. Ask the handler for a plan, working on the machine as it is after everything so far.
5. For a pipe, send the left side's stdout to the command on the right as its input. The left side's events stay and its stderr is still printed, as in bash (`ls nope | wc -l` shows the error, then `0`); only its stdout is not.
6. For `&&`, `||` and `;`, decide from the exit code whether to continue, then repeat.
7. Join all steps into a single plan.

Because planning is instant and pure, a line such as `docker rm -f $(docker ps -aq) && docker volume prune -f` becomes one plan that plays from start to end.

## 6. Playback

Playback lives in `src/features/playback` and is driven by the workspace store.

| State | Meaning | Prompt |
|---|---|---|
| `idle` | Waiting for a command | Active |
| `playing` | Steps are being applied one after another | Locked; Ctrl+C works |
| `paused` | Step mode is on, or the student pressed pause | Locked; Next and Ctrl+C work |
| `attached` | A foreground container, `logs -f`, `stats`, `top` or a question holds the terminal | Locked; Ctrl+C works. A question takes the next typed line, and `top` takes keys |

Rules:

- A step is applied completely or not at all. **After every step the machine must make sense**, because the student may stop there.
- Ctrl+C, or the button with that name under the shell, prints `^C` and asks the engine for an interrupt plan. What it reaches is the `attachment` of the step that is playing or of the plan that is attached, else `{ kind: 'command' }`, or `{ kind: 'prompt' }` when nothing runs.
- When the interrupt plan has no attachment, the steps that are left are dropped, the interrupt plan plays, and the prompt comes back with its exit code. That is 130 for an ordinary command.
- When it still has an attachment, the container ignored Ctrl+C: the steps that are left go on, and the new attachment replaces the old one, because it counts the ignored presses.
- For `docker run` in the foreground Ctrl+C usually stops the container. For `docker logs -f` it only stops following, with exit code 0.
- A step is applied when it starts, and it lasts as long as its own duration or until everything in the picture has arrived, whichever is longer. `playPlans` asks the machine view for that time through `measureStepMs`, so the two features do not import each other.
- **Looking back** shows saved snapshots of the last plan. It changes what is displayed, never the machine. Typing a new command returns to the present.
- **Replay** plays those snapshots again. It prints nothing, because the shell already has the output. It needs a speed other than instant.
- When the page is hidden, the motions end at once and playback pauses.
- At instant speed, all steps are applied together and the view jumps to the end state.

### Time

The machine stores real timestamps, so `docker ps` can say "Up 3 minutes". Some things happen later on their own: a container running `sleep 5` exits, a health check passes. The engine offers `planElapsedTime(machine, nowMs)`, which returns the events that are due. The store calls it before each command and once per second while the page is visible, but not while a plan plays: the plan has those changes in its own steps. No timers live inside the engine. While a command is attached, the store passes the same events to `planWhileAttached`, which returns new log lines, the next screen of `docker stats` or `top`, or the end of the command.

A restart policy works the same way. When the main process ends by itself, `container.restarting` notes when the next start is due, and `planElapsedTime` returns that start, and the end after it, when their time has come. A terminal that is attached to a container goes back to the prompt when one of these events ends the container's process: `docker logs -f` with exit code 0, `docker run` with the exit code of the event, and a shell or `top` of `docker exec -it` with 137.

## 7. State

| State | Lives in | Saved in browser | Notes |
|---|---|---|---|
| Machine: images, containers, networks, volumes, files, shell sessions | `workspace-store` | Yes, per lab | Changed only by applying events |
| Current plan, snapshots, playback state | `workspace-store` | No | A reload lands on the last completed step |
| Command history, and finished lines with their exit codes | `workspace-store` | History only | `features/lab/follow-lab.ts` works out the finished tasks from the machine after every step |
| Finished lessons and tasks, last lesson | `progress-store` | Yes | |
| Speed, step mode, text size, reduced motion choice | `settings-store` | Yes | |
| Text on the terminal screen | xterm.js | No | On reload the shell prints "Welcome back. Your machine is as you left it." |

**Saved data** goes through `src/lib/storage.ts`, which is the only file allowed to touch `localStorage`. It adds a version number, checks the shape with a schema when loading, and tells the caller whether the data is missing, damaged or blocked, so that it can go on with defaults. Formats are in [08-simulator-spec.md, section 12](08-simulator-spec.md#12-saved-data).

## 8. The machine view

The view never decides what happened. It answers two questions, each with a pure function:

1. **What is there?** `buildScene(machine, scene, focus)` returns nodes and lines with positions.
2. **What just moved?** `cuesForEvent(event)` returns a list of motions, such as "a packet travels from A to B".

React draws the scene as SVG and Motion plays the cues. Details are in [09-animation-spec.md](09-animation-spec.md).

## 9. Lessons and labs

- A **lesson** is an MDX file with a checked header (title, module, order, lab, scene). See [10-curriculum.md](10-curriculum.md).
- A **lab** is a TypeScript file: starting machine, starting files, tasks and hints. A task has a function that looks at the machine and answers yes or no. It checks the **result**, so any correct route counts.
- A lesson names its lab. The page passes only the lab ID to the workspace, which loads that lab's file on demand through `labs/load-lab.ts`.
- A lesson is checked while the site is built (`content/check-lesson.ts`). A missing section, lab, scene, glossary term or command stops the build and names the lesson.

## 10. Loading and performance

- Theory HTML arrives first. The workspace uses `client:only="react"`, with a same-sized placeholder so nothing jumps.
- The file editor is loaded the first time a file is opened. Only `features/editor/CodeEditor.tsx` imports CodeMirror, and the size check knows that name. The list of open files and the buttons around them are always there, because `nano` in the shell has to reach them.
- Each lab is its own chunk, and so is each scene of the machine view. A page loads the scene its lesson opens with, and another one when its tab is pressed. The dot on a tab therefore comes from a list of what each scene draws (`cues/find-scene-with-news.ts`), not from the scene itself.
- Data that several simulated images share is written once. Compression only finds repeats that are close together, so the second copy of a long list costs as much as the first.
- The two fonts are preloaded and limited to the Latin character set.
- **Large data of the engine is loaded on demand**: the images of nginx, redis and postgres and `ubuntu:latest`, one part for each tag, the check of changed nginx settings, what `apk` and `apt-get` print and write, and the `--help` texts. So is the code of commands that only some lessons use: builds, `inspect`, `history`, `df` and the prune commands, `stats` and `top`, the network tools inside containers, and `cp`, `update`, `info`, `port` and `docker top`. Their definitions, with the options, are always there, because Tab and the Commands page need them; the plan is in a file `plan-*.ts`. Each part is one file, `src/engine/data/*.data.ts`. The engine stays synchronous and pure. When it needs a part that is not there, it throws `MissingEngineData`, which names the part. The workspace store then loads the part with `src/stores/load-engine-data.ts` and plans the same line again. Planning changes nothing, so asking twice is safe, and no list of "which command needs what" can be wrong: a student never sees an error because something was not loaded. Meanwhile the prompt is away, the line of the narration says so, and Ctrl+C gives the command up. When the connection fails, the shell says that in our own words. The machine of a page is shown only after everything its images need is there, because the machine view and the clock cannot wait.
- **A lesson loads its data ahead.** The build runs every command of a lesson and the solution of its lab (`src/content/lesson-data.ts`), notes which parts they asked for, and the page loads these in the background after the shell is ready. The tests have all data from the start (`tests/setup-engine-data.ts`), and `src/stores/load-engine-data.test.ts` tests a page that has none.
- Budget for a lesson page: under 100 KB of JavaScript before the workspace, under 480 KB compressed in total. `npm run build` ends with `npm run check:size`, which measures every built lesson page: its scripts, everything they import, and the lab, the scene and the engine data of that lesson. It fails above 480 KB (1 KB is 1000 bytes). `npm run check:size -- --files` lists what a page loads. If a budget has to change, record it in [14-decisions.md](14-decisions.md).

## 11. Errors

| Kind | Example | What happens |
|---|---|---|
| Student mistake | Wrong container name | A normal plan with Docker's error text and exit code. Not a JavaScript error. |
| Unsupported feature | `docker plugin install` | A normal plan: "This simulator does not support `docker plugin install` yet." plus a hint that names something that works in the open shell. Exit code 1. |
| Bug in our code | Reducer gets an unknown container ID | The engine throws. The workspace error boundary shows "The simulator hit a bug" with a Reset lab button. The page text keeps working. |
| Storage blocked | Private browsing | A single notice, then everything runs without saving |
| Saved progress damaged | A half-written value | The same notice. The data is left alone until the student presses "Start again with no progress" |

## 12. Security

The site has no secrets, no accounts and no server, which removes most risks. What remains:

- Student input is only ever parsed by our own code. Never use `eval`, `new Function` or `dangerouslySetInnerHTML`.
- Text written to the terminal from student files has control characters removed first, so a file cannot take over the screen.
- An imported progress file is checked against the schema before use.
- Response headers are set in `public/_headers`, see [12-deployment.md](12-deployment.md).

## 13. How to extend it

| To add | Do this |
|---|---|
| A command | Capture real output, add a definition and handler, register it, write tests. Only add an event if no existing one fits. |
| A simulated image | Add an entry to `engine/catalogue` and choose a behaviour |
| A lesson | Add an MDX file and a lab file. No other code changes. |
| A scene | Add `scenes/<name>-scene.ts`, and its name in `BUILT_SCENES`, `load-scene.ts` and `find-scene-with-news.ts`. Reuse existing motions. |
| Another tool, such as `kubectl` | Add a folder under `engine/commands` with its own events. Shell, playback and labs stay as they are. |
