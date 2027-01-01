# 01. Product specification

What we are building, for whom, and how we know it is finished.

## 1. Summary

A free website where students learn Docker from zero to advanced. Each lesson has three parts working together:

1. **Theory** in plain language.
2. **A shell** in the page where the student types real Docker commands and gets realistic output.
3. **A live picture of the machine** that animates what each command does: layers downloading, containers starting, packets crossing networks.

There is no sign-up. A student opens the site and starts typing.

**Working name: HULL.** Docker's [trademark guidelines](https://www.docker.com/legal/trademark-guidelines/) do not allow "Docker" in the title of a website, product or domain name, but they do allow using the word to describe what the material teaches. "HULL: learn Docker by watching it work" is fine; "DockerLearn" is not. The name lives in one file, `src/config/site.ts`, so it can change at any time. Check that a final name is free before buying a domain.

## 2. Decisions already made

| Decision | Consequence |
|---|---|
| The shell is **simulated** | No real containers run. A TypeScript simulator in the browser produces the output. |
| **No backend, database or accounts** | The site is static files. Progress is saved in the student's browser only. |
| **Completely free** to build and run | Only free, open-source packages and free static hosting. |
| Students can **start immediately** | No login wall, no email capture, no onboarding form. |

## 3. Who it is for

| Person | Situation | What they need |
|---|---|---|
| **Ayesha, beginner** | University student, knows a little programming, has never used a terminal seriously | Every term explained, commands she can click to insert, errors that tell her what to do next |
| **Bilal, working beginner** | Junior developer who copies Docker commands without understanding them | To see what the commands actually change, and to break things safely |
| **Sana, advancing** | Uses Docker daily, preparing for a DevOps role | Networking, Compose, builds, security and internals, without sitting through the basics |
| **Omar, teacher** | Runs a class with slow or locked-down lab computers | A site that works on any browser with nothing to install, and links straight to a lesson |

## 4. Functional requirements

Priority: **M** must have for 1.0, **S** should have, **C** could have. Phase numbers refer to [13-build-plan.md](13-build-plan.md).

### Learning content

| ID | Requirement | Priority | Phase |
|---|---|---|---|
| FR-01 | Students can browse a curriculum of nine modules, beginner to advanced | M | 4 |
| FR-02 | Any lesson can be opened directly by its link, in any order | M | 4 |
| FR-03 | Every lesson has theory, at least one runnable example and a lab. Exception: `foundations/why-containers` has no command and no lab, as [10-curriculum.md](10-curriculum.md) says | M | 4 |
| FR-04 | Clicking a command in the theory inserts it at the prompt without running it | M | 4 |
| FR-05 | Every lesson has a "Try it on your own computer" section | M | 4 |
| FR-06 | Glossary terms show a short definition on hover, focus and tap | S | 4 |
| FR-07 | Students can search lessons, commands and glossary | S | 10 |
| FR-08 | A command reference lists every simulated command with its options | M | 4 |

### Shell

| ID | Requirement | Priority | Phase |
|---|---|---|---|
| FR-10 | The shell accepts typed commands and prints output matching real Docker | M | 1, 2 |
| FR-11 | Up and Down recall history; Tab completes commands, options and object names | M | 2 |
| FR-12 | Ctrl+C stops the running command, also with a button for keyboards without Ctrl; Ctrl+L clears the screen | M | 2 |
| FR-13 | `&&`, `\|\|`, `;`, pipes, `>`, `>>`, quotes, variables and `$(...)` work | M | 1 |
| FR-14 | `docker run -it` and `docker exec -it` open a shell inside the simulated container | M | 2 |
| FR-15 | An unsupported command or option says so clearly and never pretends to work | M | 1 |
| FR-16 | Errors match Docker's wording, followed by an optional plain-language hint | M | 1 |
| FR-17 | Students can create and edit files such as `Dockerfile` and `compose.yaml` | M | 5 |

### Machine view

| ID | Requirement | Priority | Phase |
|---|---|---|---|
| FR-20 | Every command that does something plays an animation of what it does | M | 3 |
| FR-21 | Output and animation always agree, because both come from the same plan | M | 1, 3 |
| FR-22 | Playback can run at 0.5x, 1x, 2x or instantly | M | 3 |
| FR-23 | Step mode pauses after each step, with a one-sentence explanation | M | 3 |
| FR-24 | Students can look back through the steps of the last command | S | 3 |
| FR-25 | Selecting an object shows its details | S | 3 |
| FR-26 | Dedicated scenes exist for layers, builds, networks, volumes, Compose and kernel isolation | M | 3 to 9 |

### Labs and progress

| ID | Requirement | Priority | Phase |
|---|---|---|---|
| FR-30 | Each lab has tasks that tick themselves off when the machine reaches the goal | M | 4 |
| FR-31 | A task accepts any correct route, not one exact command | M | 4 |
| FR-32 | Each task offers hints that get more specific | M | 4 |
| FR-33 | A lab can be reset to its starting state | M | 4 |
| FR-34 | Progress and settings survive a reload | M | 4 |
| FR-35 | Progress can be exported to a file and imported on another device | S | 10 |
| FR-36 | A free playground offers an empty machine with no tasks | M | 4 |

## 5. Quality requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR-01 | Theory is readable without JavaScript | Playwright test with JavaScript off |
| NFR-02 | Lesson page Largest Contentful Paint under 2.5 s on a simulated mid-range phone | Lighthouse |
| NFR-03 | A plan for any single command is computed in under 50 ms | Vitest timing test |
| NFR-04 | Animation holds 60 frames per second with 12 containers on a normal laptop | Browser performance panel |
| NFR-05 | Meets WCAG 2.2 AA; body text reaches 7:1 contrast | axe tests and the table in [05-theme.md](05-theme.md) |
| NFR-06 | Everything works by keyboard alone | Manual checklist in [11-testing.md](11-testing.md) |
| NFR-07 | With reduced motion on, nothing travels or pulses, but every step is still shown | Playwright test |
| NFR-08 | Works in the current and previous version of Chrome, Edge, Firefox and Safari | Playwright on Chromium, Firefox and WebKit |
| NFR-09 | Student input is never sent anywhere | No network calls after page load, checked in Playwright |
| NFR-10 | Simulator code has at least 90% line coverage | Vitest coverage |
| NFR-11 | Total hosting cost is zero | [12-deployment.md](12-deployment.md) |

**Screen sizes.** Theory works at any width from 360 px. The shell and machine view are designed for 1024 px and up. Below that they stack, with tabs to switch between lesson, shell and machine.

## 6. Out of scope for 1.0

- Running real containers.
- Accounts, leaderboards, certificates, comments or teacher dashboards.
- Kubernetes labs. One lesson explains where it fits.
- Windows containers and Docker Desktop screens.
- Languages other than English. Text is kept in content files so translation stays possible.
- A light theme.

## 7. User stories with acceptance criteria

**US-1. First container.** As a beginner, I want to run a container within a minute of arriving, so that I feel it work before I read much.
- From the home page, one click leads to a lesson with a ready prompt.
- `docker run hello-world` prints the real message.
- The machine view shows the request reaching the daemon, the image arriving from the registry, the container starting, then exiting.

**US-2. Understand a failure.** As a student, I want an error to teach me something, so that I don't get stuck.
- Starting a second container on the same port prints Docker's real "port is already allocated" error.
- The machine view shows both containers and marks the port they are fighting over.
- A hint suggests picking another host port or removing the first container.

**US-3. See the build cache.** As a developer, I want to see why my build is slow, so that I order my Dockerfile properly.
- Changing only source code and rebuilding shows the dependency layers marked `CACHED`.
- Swapping two lines in the Dockerfile and rebuilding visibly breaks the cache from that point down.

**US-4. Return later.** As a returning student, I want to continue where I stopped.
- The home page shows "Continue" with the last lesson.
- Finished lessons are marked in the curriculum.
- If browser storage is unavailable, the site still works and says that progress will not be saved.

**US-5. Slow it down.** As a student who missed what happened, I want to step through a command.
- Step mode waits for me after each step.
- I can move back and forward through the last command without changing the machine.

## 8. Risks

| Risk | Effect | Response |
|---|---|---|
| Docker has a huge number of commands and options | Work never finishes | Support only what the curriculum uses. The list is fixed in [08-simulator-spec.md](08-simulator-spec.md). |
| Students take the simulation for the real thing | They are surprised later | A visible "Simulated" label on the shell, honest unsupported messages, and "Try it on your own computer" in every lesson |
| Docker changes its output | Lessons look outdated | Target version is stated in one place, and captures can be redone |
| Animation work grows without limit | Release slips | Every event reuses the small set of motions in [09-animation-spec.md](09-animation-spec.md) |
| Browser data is cleared | Progress is lost | Export and import, plus a clear note in settings |

## 9. Success measures

With no analytics backend, judge by watching people. Before 1.0, sit with five students and check:

- All five run their first container without help.
- At least four can explain the difference between an image and a container after module 2.
- At least four finish the Compose lab in module 8 with hints only.
