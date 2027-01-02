# 13. Build plan

The order of work, with a finish line for each phase. Do the phases in order: each one stands on the last.

**How to use this with Claude Code.** Start a new session for each phase and paste its prompt. Review and merge before moving on. Tick the boxes here as work is finished, so that the next session knows where things stand.

| Phase | Result | Releases |
|---|---|---|
| 0 | Empty project that builds, tests and lints | |
| 1 | Simulator for images and containers, no interface | |
| 2 | Working shell on a page | |
| 3 | Machine view with playback | |
| 4 | Site, lessons and labs for modules 1 to 3 | 0.1 |
| 5 | File editor, builds, module 4 | 0.2 |
| 6 | Storage and networking, modules 5 and 6 | 0.3 |
| 7 | Registries, module 7 | |
| 8 | Compose, module 8 | 0.4 |
| 9 | Advanced topics, module 9 | 0.5 |
| 10 | Search, export, review, launch | 1.0 |

**The site goes online once, after phase 10.** The numbers in the last column are versions: tags on `main` that say how far the work is. They are not put online. No phase before the end of phase 10 prepares a deployment: [12-deployment.md](12-deployment.md).

---

## Before phase 0. Git

- [x] Git identity set, repository created, documents committed: [15-git-workflow.md](15-git-workflow.md), sections 1 and 2
- [x] Pushed to GitHub: section 3

**Finished when** `git status` says there is nothing to commit and the documents are visible on GitHub.

Every phase starts on a new branch from an up-to-date `main` and ends with a merged pull request.

## Phase 0. Set up

- [x] Install packages and add the config files from [02-requirements.md](02-requirements.md)
- [x] Add `tokens.css`, `global.css` and `prose.css` from [05-theme.md](05-theme.md)
- [x] Add `src/config/site.ts` and `src/config/modules.ts`
- [x] Base layout and a plain home page using the theme
- [x] Automatic checks from [12-deployment.md](12-deployment.md)
- [ ] After the first green check, protect `main`: [15-git-workflow.md](15-git-workflow.md), section 4

**Finished when** `npm run verify` passes on a clean copy, and importing `react` inside `src/engine` makes lint fail.

> **Prompt:** Read CLAUDE.md, docs/02-requirements.md, docs/04-folder-structure.md and docs/05-theme.md. Create the branch `phase-0/setup`. Do phase 0 of docs/13-build-plan.md only, except protecting `main`, which I do on GitHub. Copy the config files exactly. Don't create folders for later phases. Run `npm run verify` and show me the result.

## Phase 1. Simulator core

- [x] Types, reducer, plan builder and IDs from [08-simulator-spec.md](08-simulator-spec.md)
- [x] `assertMachineIsValid` and the test helpers
- [x] Shell language: words, quotes, variables, `$(...)`, `&&`, `||`, `;`, pipes, `>`, `>>`
- [x] Command registry and option parser, with Docker's flag errors and `--help`
- [x] Formatters: tables, sizes, ages
- [x] Simulated files and the host commands
- [x] Catalogue: `hello-world`, `alpine`, `ubuntu`, `busybox`, `nginx`, `redis`, `postgres`
- [x] Every command marked phase 1
- [x] `planLine`, `planInterrupt`, `planElapsedTime`, `suggestCompletions`
- [x] Commands inside a container

**Finished when** a test runs this whole story and every line matches the captures: pull nginx, run it with a port, list it, fail on the same name, fail on the same port, read logs, stop, remove, remove the image. Engine line coverage is at least 90%.

> **Prompt:** Read CLAUDE.md, docs/03-architecture.md, docs/06-coding-instructions.md and docs/08-simulator-spec.md. Do phase 1 of docs/13-build-plan.md. Work in this order: core types and reducer, shell language, option parser, then one command at a time. For each command, read its real output in docs/real-output first, write the test, then the code. Commit after each command. Stop and ask me if the spec and the real output disagree.

## Phase 2. Shell

- [x] Workspace store with machine, plan and playback state
- [x] Playback without the view: steps in order, speed, stop, instant
- [x] xterm panel with theme, resizing and prompt
- [x] Line editing: cursor keys, Home, End, Ctrl+A, E, U, K, W, L, C, history, Tab completion, paste
- [x] Lines that replace each other, for pull progress
- [x] Shells inside containers, and foreground containers with Ctrl+C
- [x] The yes/no question of `image prune`, `container prune` and `system prune` without `-f`
- [x] `docker stats` without `--no-stream`, and `top` inside a container, that go on updating until Ctrl+C or `q`
- [x] A temporary page at `/playground`

**Finished when** a person can use the shell for five minutes without noticing it is not a real terminal, for the supported commands.

> **Prompt:** Read CLAUDE.md, docs/03-architecture.md sections 5 to 7, and docs/05-theme.md section 7. Do phase 2 of docs/13-build-plan.md. Keep the line editor as plain logic with its own tests, separate from xterm. Then check it in a real browser and tell me what you tried.

## Phase 3. Machine view

- [x] Scene and cue types, `cuesForEvent`
- [x] Overview and Layers scenes with tests
- [x] Nodes for every object kind, in the shapes from the theme
- [x] The six motions, driven by playback
- [x] Control bar, narration, step mode, looking back, replay
- [x] Inspector
- [x] Reduced motion, hidden list for screen readers, keyboard

**Finished when** `docker run -d -p 8080:80 nginx` can be followed with the sound off and the shell hidden, and someone new can say what happened.

> **Prompt:** Read CLAUDE.md, docs/09-animation-spec.md and docs/05-theme.md. Do phase 3 of docs/13-build-plan.md. Build `buildScene` and `cuesForEvent` as pure functions with tests before any React. Use only the six motions. Take screenshots of each step of `docker run` and check them against the spec.

## Phase 4. Site and first lessons (release 0.1)

- [x] Content collections, lesson page, layout with movable dividers, phone layout
- [x] Home, curriculum, commands, glossary, about, 404
- [x] Link the command reference page in the hint under "This simulator does not support ..." (`src/engine/commands/docker/errors.ts`)
- [x] Content components
- [x] Lab loader, task list, hints, reset
- [x] Progress and settings, saved safely
- [x] Memory bar in the Kernel scene for containers with a memory limit (moved forward from phase 9)
- [x] Kernel scene (simple version) and Network scene (one container and the host)
- [x] 19 lessons: modules 1 to 3
- [x] Glossary terms used in them
- [x] Journeys 1 to 7 and 10 to 13

**Finished when** three people who do not know Docker finish module 1 without help.

> **Prompt (site):** Read CLAUDE.md, docs/01-product-spec.md, docs/05-theme.md and docs/10-curriculum.md. Do the site part of phase 4 in docs/13-build-plan.md, with one complete lesson: foundations/first-container. Stop there so I can review it before you write more lessons.

> **Prompt (each lesson):** Read docs/10-curriculum.md. Write the lesson `<lesson ID>` and its lab. Run every command in the simulator and use only output it really prints. Add new terms to the glossary. Run the lab test.

## Phase 5. Building images (release 0.2)

- [x] File editor panel with tabs; `nano`, `vi` and `code` open it
- [x] Dockerfile parser with real error messages
- [x] Cache keys, stages, `.dockerignore`, `RUN` recipes
- [x] `build` and the other phase 5 commands
- [x] Build cache in `system df` and `system prune`
- [x] Build scene
- [x] Catalogue: `node`, `python`, `golang`
- [x] Lessons 1 to 4 of module 4: first-dockerfile, instructions, cache, cmd-and-entrypoint
- [x] Lessons 5 to 8 of module 4: arg-and-env, dockerignore, multi-stage, best-practices
- [ ] Journey 8

**Finished when** changing one source file gives the same pattern of `CACHED` lines as the capture in `real-output/03-build-and-advanced.md`.

> **Prompt:** Read CLAUDE.md and docs/08-simulator-spec.md section 10. Do phase 5 of docs/13-build-plan.md. Start with the Dockerfile parser and cache keys, fully tested, then the build command, then the editor and scene.

## Phase 6. Storage and networking (release 0.3)

- [ ] Volume and network commands; mounts that really share files between containers
- [ ] IP addresses, names, reachability between containers, host ports
- [ ] `curl`, `ping`, `nslookup`, `wget` using those rules; `tar` for backups
- [ ] Container names and `nslookup` on user networks made with `docker network create`, not only with test events
- [ ] Anonymous volumes, for images with a `VOLUME` such as redis and postgres, and `rm -v`
- [ ] `docker inspect` of postgres and redis containers, which have a volume
- [ ] Volumes, networks, redis and postgres in `system df` and `system prune`
- [ ] Storage scene, full Network scene
- [ ] 11 lessons of modules 5 and 6

**Finished when** a table test covers reachability for every pairing of: same network, different network, default bridge, internal network, host, none.

> **Prompt:** Read CLAUDE.md and docs/08-simulator-spec.md. Do phase 6 of docs/13-build-plan.md. Write one pure function that decides whether a connection succeeds and why not, test it with a table of cases, and use it for curl, ping, nslookup and wget.

## Phase 7. Registries

- [ ] `login`, `logout`, `push`, `search`; running `registry:2` makes `localhost:5000` work
- [ ] Layers that already exist are not uploaded again
- [ ] Registry scene, 4 lessons

**Finished when** a student can push to `localhost:5000`, delete the local image and pull it back.

> **Prompt:** Read CLAUDE.md and docs/real-output/04-registry-and-errors.md. Do phase 7 of docs/13-build-plan.md. Never ask for or save a real password: any password is accepted and none is stored.

## Phase 8. Compose (release 0.4)

- [ ] Parser and validation with line numbers, variables from `.env`
- [ ] Start order, health conditions, only changing what differs
- [ ] All Compose commands in the list, Compose scene
- [ ] 8 lessons, journey 9

**Finished when** the output of `up`, `ps`, `logs` and `down` matches `real-output/02-compose.md`.

> **Prompt:** Read CLAUDE.md, docs/08-simulator-spec.md and docs/real-output/02-compose.md. Do phase 8 of docs/13-build-plan.md. Compose must reuse the existing network, volume and container logic, not copy it.

## Phase 9. Advanced (release 0.5)

- [ ] Remaining options: capabilities, read-only, secrets, platforms
- [ ] Swarm commands with three simulated machines, Swarm scene, full Kernel scene (namespaces and a gauge for the CPU; the memory bar was done in phase 4)
- [ ] 11 lessons

**Finished when** the final project can be completed using only hints.

> **Prompt:** Read CLAUDE.md and module 9 in docs/10-curriculum.md. Do phase 9 of docs/13-build-plan.md. Before writing the Swarm code, propose how to extend the Machine type for several machines and wait for my answer.

## Phase 10. Finish (release 1.0)

- [ ] Search with Pagefind
- [ ] Export and import of progress
- [ ] Content Security Policy
- [ ] Speed budget, all browsers, all checks by hand
- [ ] Sit with five students, fix what confuses them
- [ ] Final name, domain and favicon

> **Prompt:** Read CLAUDE.md, docs/01-product-spec.md section 5 and docs/11-testing.md. Do phase 10 of docs/13-build-plan.md. Go through every quality requirement and show me the evidence for each one.
