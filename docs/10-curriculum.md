# 10. Curriculum and content guide

What is taught, in which order, and how to write a lesson and a lab.

## 1. How a lesson works

Every lesson takes 8 to 15 minutes and follows the same path:

1. **The problem** (2 to 4 sentences). Why does this exist? Start from something that goes wrong without it.
2. **The idea.** Plain words, at most one diagram or table.
3. **See it.** A command to run, with what to watch for in the machine view.
4. **How it works.** The detail, now that the student has seen it.
5. **Break it.** A mistake people really make, on purpose, and how to read the error.
6. **Lab.** 2 to 5 tasks.
7. **Try it on your own computer.** The same thing with real Docker, and any difference from the simulator.
8. **Remember.** Three sentences at most.

A lesson without a command and a lab, such as `foundations/why-containers`, leaves out steps 3, 5 and 6. It is complete once the student has come to the end of the text.

A new command always comes after the problem it solves, never as a list to memorise.

## 2. Modules and lessons

Lesson IDs are `<module>/<name>`. The number shows only the order.

### Module 1. Foundations (phase 4, beginner)

| # | Lesson | ID | Commands | Scene | Lab goal |
|---|---|---|---|---|---|
| 1 | Why containers exist | `foundations/why-containers` | none | Overview | None: a short "sort these problems" exercise in text |
| 2 | Your first container | `foundations/first-container` | `docker run hello-world` | Overview | Run it twice; notice there is no second download |
| 3 | Containers and virtual machines | `foundations/containers-vs-vms` | `docker run alpine uname -a`, `uname -a` | Kernel | Show that host and container report the same kernel |
| 4 | How Docker is built | `foundations/architecture` | `docker version`, `docker info` | Overview | Find the client and server versions |
| 5 | Shell basics you need | `foundations/shell-basics` | `ls cd cat mkdir echo`, pipes | Overview | Create a folder and a file |

### Module 2. Using images (phase 4, beginner)

| # | Lesson | ID | Commands | Scene | Lab goal |
|---|---|---|---|---|---|
| 1 | Images and containers | `images/image-vs-container` | `pull`, `run`, `ps -a` | Overview | Start three containers from one image |
| 2 | Layers | `images/layers` | `history`, `pull` | Layers | Pull two images that share a layer |
| 3 | Listing and reading images | `images/listing` | `images`, `inspect` | Layers | Find the port that nginx exposes. Explains old and new `docker images` output |
| 4 | Names, tags and digests | `images/tags-and-digests` | `tag`, `pull name:tag` | Layers | Give one image two names. Why `latest` is not "newest" |
| 5 | Cleaning up images | `images/cleanup` | `rmi`, `image prune`, `system df` | Layers | Remove an image that is in use, the right way |

### Module 3. Running containers (phase 4, beginner)

| # | Lesson | ID | Commands | Scene | Lab goal |
|---|---|---|---|---|---|
| 1 | The life of a container | `containers/lifecycle` | `create start stop rm ps -a` | Overview | Take one container through every state |
| 2 | Foreground and background | `containers/detached` | `run`, `run -d`, Ctrl+C | Overview | Keep nginx running after getting the prompt back |
| 3 | Reading logs | `containers/logs` | `logs -f --tail` | Overview | Find why a container stopped |
| 4 | Publishing ports | `containers/ports` | `run -p`, `port`, `curl` | Network | Reach nginx; then solve a port conflict |
| 5 | Going inside | `containers/exec` | `exec -it`, `run -it` | Overview | Change a web page inside a container |
| 6 | Settings through variables | `containers/environment` | `-e`, `--env-file` | Overview | Fix a Postgres container that refuses to start |
| 7 | Exit codes and debugging | `containers/exit-codes` | `inspect`, `logs`, `ps -a` | Overview | Diagnose four broken containers |
| 8 | Restarting and limits | `containers/limits-and-restarts` | `--restart`, `--memory`, `--cpus`, `stats` | Kernel | Watch a container be killed for using too much memory |
| 9 | Copying and comparing files | `containers/files` | `cp`, `diff` | Layers | Take a config file out of a container |

### Module 4. Building images (phase 5, intermediate)

| # | Lesson | ID | Commands | Scene | Lab goal |
|---|---|---|---|---|---|
| 1 | Your first Dockerfile | `building/first-dockerfile` | `build -t` | Build | Package a small Node.js app |
| 2 | Every instruction explained | `building/instructions` | `FROM WORKDIR COPY RUN ENV EXPOSE` | Build | Fix a Dockerfile with four mistakes |
| 3 | The build cache | `building/cache` | `build`, `--no-cache` | Build | Reorder lines so that a code change rebuilds only one layer |
| 4 | CMD and ENTRYPOINT | `building/cmd-and-entrypoint` | `run image args`, `--entrypoint` | Build | Make an image that behaves like a command |
| 5 | ARG and ENV | `building/arg-and-env` | `--build-arg` | Build | Choose a version at build time |
| 6 | Keeping files out | `building/dockerignore` | `.dockerignore` | Build | Shrink the build context |
| 7 | Multi-stage builds | `building/multi-stage` | `--target`, `COPY --from` | Build | Make a large Go image small |
| 8 | Good Dockerfiles | `building/best-practices` | Review | Build | Improve a poor Dockerfile until every check passes |

### Module 5. Keeping data (phase 6, intermediate)

| # | Lesson | ID | Commands | Scene | Lab goal |
|---|---|---|---|---|---|
| 1 | Why data disappears | `storage/writable-layer` | `rm`, `diff` | Layers | Lose data on purpose |
| 2 | Volumes | `storage/volumes` | `volume create`, `-v` | Storage | Replace a database container and keep its data |
| 3 | Bind mounts | `storage/bind-mounts` | `-v $(pwd):/app`, `--mount` | Storage | Edit a page and see the change at once |
| 4 | tmpfs and read-only | `storage/tmpfs-and-read-only` | `--tmpfs`, `--read-only`, `:ro` | Storage | Run a container that can write only to memory |
| 5 | Backup and restore | `storage/backup` | `run --rm -v` with `tar` | Storage | Move a volume's data into a new volume |

`tar` must be added to the in-container commands for lesson 5.

### Module 6. Networking (phase 6, intermediate)

| # | Lesson | ID | Commands | Scene | Lab goal |
|---|---|---|---|---|---|
| 1 | How containers connect | `networking/bridge` | `network ls`, `inspect` | Network | Find a container's IP address |
| 2 | Names instead of addresses | `networking/dns` | `network create`, `--network` | Network | Make `ping cache` work |
| 3 | Published and private | `networking/published-vs-private` | `-p`, `curl` | Network | Keep a database private while the site is public |
| 4 | Separating networks | `networking/isolation` | `connect`, `disconnect`, `--internal` | Network | Build a front, API and database with two networks |
| 5 | Host and none | `networking/host-and-none` | `--network host`, `none` | Network | Compare all three |
| 6 | Finding network problems | `networking/troubleshooting` | `nslookup`, `ping`, `curl`, `inspect` | Network | Fix three broken setups |

### Module 7. Registries (phase 7, intermediate)

| # | Lesson | ID | Commands | Scene | Lab goal |
|---|---|---|---|---|---|
| 1 | What a registry is | `registries/what-is-a-registry` | `search`, `pull` | Registry | Read a full image name |
| 2 | Pushing your image | `registries/push` | `login`, `tag`, `push` | Registry | Publish an image under your account |
| 3 | Running your own registry | `registries/private-registry` | `run registry:2` | Registry | Push to `localhost:5000` and pull it back |
| 4 | Versions people can trust | `registries/versioning` | `tag`, digests | Registry | Publish 1.2.0, 1.2 and 1 correctly |

### Module 8. Many containers and Compose (phase 8, intermediate)

| # | Lesson | ID | Commands | Scene | Lab goal |
|---|---|---|---|---|---|
| 1 | Three containers by hand | `compose/by-hand` | `network`, `volume`, `run` | Network | Start a web app, API and database, and feel the pain |
| 2 | Your first Compose file | `compose/first-file` | `up`, `ps`, `down` | Compose | The same app with one command |
| 3 | Services, networks, volumes | `compose/services` | `config`, `logs` | Compose | Turn `docker run` commands into Compose |
| 4 | Start order and health | `compose/health-and-order` | `depends_on`, `healthcheck` | Compose | Fix an API that starts before its database |
| 5 | Settings and `.env` | `compose/environment` | `--env-file`, `config` | Compose | Run the same file with two setups |
| 6 | Building with Compose | `compose/building` | `up --build`, `watch` | Compose | Change code and update one service |
| 7 | Profiles and extra files | `compose/profiles-and-overrides` | `--profile`, `-f` | Compose | Add debug tools only when asked |
| 8 | Scaling | `compose/scaling` | `--scale` | Compose | Run three workers; understand the port conflict |

### Module 9. Advanced (phase 9, advanced)

| # | Lesson | ID | Commands | Scene | Lab goal |
|---|---|---|---|---|---|
| 1 | Namespaces | `advanced/namespaces` | `ps`, `top`, `hostname` | Kernel | See one process from inside and outside |
| 2 | Control groups | `advanced/cgroups` | `stats`, `update`, `--pids-limit` | Kernel | Limit a runaway process |
| 3 | How layers are stacked | `advanced/union-filesystem` | `diff`, `history` | Layers | Explain why deleting a file does not shrink an image |
| 4 | containerd and runc | `advanced/runtimes` | `info`, `inspect` | Kernel | Follow `docker run` from client to process |
| 5 | Safer containers | `advanced/security` | `USER`, `--cap-drop`, `--read-only` | Kernel | Harden a container step by step |
| 6 | Secrets | `advanced/secrets` | `--secret`, Compose `secrets` | Build | Remove a password from an image's history |
| 7 | Images for several processors | `advanced/multi-platform` | `buildx build --platform` | Registry | Publish for amd64 and arm64 |
| 8 | Many machines: Swarm | `advanced/swarm` | `swarm init`, `service scale` | Swarm | Keep a service running when a machine fails |
| 9 | Where Kubernetes fits | `advanced/kubernetes` | none | Swarm | None: a comparison |
| 10 | Going to production | `advanced/production` | Review | Compose | A checklist applied to a real Compose file |
| 11 | Final project | `advanced/final-project` | Everything | Overview | Build, secure, publish and run a full app without step-by-step help |

**Total: 61 lessons.**

## 3. Lesson file

```mdx title="example-lesson.mdx"
---
title: Publishing ports
summary: Open a door from your computer into a container.
module: containers
order: 4
minutes: 12
level: beginner
scene: network
labId: containers/ports
commands: ['docker run', 'docker port', 'curl']
---

You started nginx, it says it is running, and yet your browser shows nothing.
Nothing is broken. The container has its own private network, and no door is open yet.

## The idea

...

<CommandBlock command="docker run -d -p 8080:80 --name web nginx:alpine" />

<Callout kind="note">
  Read `8080:80` as **your computer's port**, then **the container's port**.
</Callout>
```

Components available in every lesson without importing:

| Component | Use |
|---|---|
| `<CommandBlock command="..." />` | A command to run. Inserts at the prompt. With `isLocal`, for the student's own computer, it can only be copied. A long command goes on in the next row. |
| `<Output lines={["...", "..."]} />` | Output to discuss, one text in double quotes per line. In a longer text, MDX would take away the spaces at the start of the lines. A test checks that the commands of the lesson print it, line for line. Of output that writes over itself, such as a build, it is what stays on the screen. |
| `<Output isTable lines={["..."]} />` | A table that must keep its columns. It scrolls sideways where it is too wide |
| `<Output olderDocker lines={["..."]} />` | A table that only older Docker versions print. The page puts a note above it that says so. Its values must be those that `docker images --format table` prints on the machine of the lesson, and a test checks that |
| `<Callout kind="note / careful / mistake">` | A short aside. At most two per lesson. |
| `<Compare leftTitle="..." rightTitle="...">` | Two things side by side, in the slots `left` and `right` |
| `<Term id="image">image</Term>` | Glossary definition. Once per term, where it first appears |
| `<TryLocally>` | The "Try it on your own computer" section |

While the site is built, `src/content/check-lesson.ts` checks what the header alone cannot show: the sections of chapter 1, the order and title from chapter 2 (`src/config/curriculum.ts`), the lab, the scene, the terms and the commands. Prettier leaves lesson files alone, because it splits a paragraph where a line starts with `<Term>`.

```ts title="src/content.config.ts"
import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { MODULE_IDS } from './config/modules';

const SCENE_IDS = [
  'overview',
  'layers',
  'build',
  'network',
  'storage',
  'registry',
  'compose',
  'kernel',
  'swarm',
] as const;

/** Turns "03-containers/04-ports.mdx" into "containers/ports", so reordering keeps links working. */
function createLessonId({ entry }: { entry: string }): string {
  return entry.replace(/\.mdx$/, '').replace(/(^|\/)\d+-/g, '$1');
}

const lessons = defineCollection({
  loader: glob({
    base: './src/content/lessons',
    pattern: '**/*.mdx',
    generateId: createLessonId,
  }),
  schema: z.object({
    title: z.string().max(60),
    summary: z.string().max(160),
    module: z.enum(MODULE_IDS),
    order: z.number().int().positive(),
    minutes: z.number().int().min(3).max(30),
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    scene: z.enum(SCENE_IDS),
    labId: z.string().nullable(),
    commands: z.array(z.string()),
  }),
});

const glossary = defineCollection({
  loader: glob({ base: './src/content/glossary', pattern: '*.md' }),
  schema: z.object({
    term: z.string(),
    // One or two whole sentences.
    definition: z.string().min(20).max(200).endsWith('.'),
  }),
});

export const collections = { lessons, glossary };
```

```ts title="src/config/modules.ts"
export const MODULE_IDS = [
  'foundations',
  'images',
  'containers',
  'building',
  'storage',
  'networking',
  'registries',
  'compose',
  'advanced',
] as const;

export type ModuleId = (typeof MODULE_IDS)[number];

export interface ModuleInfo {
  id: ModuleId;
  title: string;
  summary: string;
}

/** The order here is the order on the site. */
export const MODULES: readonly ModuleInfo[] = [
  {
    id: 'foundations',
    title: 'Foundations',
    summary: 'What containers are and why people use them.',
  },
  { id: 'images', title: 'Using images', summary: 'Find, read and tidy up ready-made images.' },
  {
    id: 'containers',
    title: 'Running containers',
    summary: 'Start, watch, enter and debug containers.',
  },
  { id: 'building', title: 'Building images', summary: 'Package your own app, small and fast.' },
  { id: 'storage', title: 'Keeping data', summary: 'Make data survive when containers do not.' },
  {
    id: 'networking',
    title: 'Networking',
    summary: 'Let the right containers talk to each other.',
  },
  {
    id: 'registries',
    title: 'Registries',
    summary: 'Share images with other people and machines.',
  },
  { id: 'compose', title: 'Many containers', summary: 'Run a whole app from one file.' },
  { id: 'advanced', title: 'Advanced', summary: 'Internals, security and running for real.' },
];
```

## 4. Lab file

```ts title="src/labs/lab-types.ts"
import type { Machine } from '@/engine';

export interface LabDefinition {
  /** Matches "labId" in the lesson. */
  id: string;
  title: string;
  /** Builds the computer the student starts with. */
  createStartingMachine: (nowMs: number) => Machine;
  tasks: readonly LabTask[];
  /** Commands that solve the lab. A test runs them to prove it can be finished. */
  solution: readonly string[];
}

export interface LabTask {
  id: string;
  /** Says what to achieve, not which command to type. */
  instruction: string;
  /** From a gentle push to nearly the answer. Two or three. */
  hints: readonly string[];
  isDone: (progress: LabProgress) => boolean;
}

export interface LabProgress {
  machine: Machine;
  /** The machine when the lab began. */
  startingMachine: Machine;
  /** Lines the student has run, oldest first. Use only when the result leaves no trace. */
  history: readonly CommandRecord[];
}

export interface CommandRecord {
  line: string;
  exitCode: number;
  /** False when it was typed into a shell inside a container. */
  isOnHost: boolean;
}
```

```ts title="src/labs/05-storage/first-volume.lab.ts"
import { createMachine } from '@/engine';
import type { LabDefinition } from '../lab-types';

export const lab: LabDefinition = {
  id: 'storage/first-volume',
  title: 'Create a volume',
  createStartingMachine: (nowMs) => createMachine('storage/first-volume', nowMs),
  tasks: [
    {
      id: 'create-volume',
      instruction: 'Create a volume named "appdata".',
      hints: [
        'Volumes have their own group of commands: docker volume.',
        'Try: docker volume create, followed by the name.',
      ],
      isDone: ({ machine }) => machine.volumes['appdata'] !== undefined,
    },
  ],
  solution: ['docker volume create appdata'],
};
```

Every lab file exports its lab as `lab`, and `load-lab.ts` finds it by its ID. No list needs to be kept.

### Rules for tasks

1. **Check the machine, not the typing.** `docker run -d` and `docker create` plus `docker start` must both pass.
2. A finished task stays finished, even if the student later removes the container.
3. Use the command history only when the result leaves no trace, such as "read the logs".
4. Every lab has a `solution`, and `lab-solutions.test.ts` proves that it completes every task.
5. Instructions say what to achieve: "Make nginx answer on port 8080", not "Run docker run -d -p 8080:80 nginx".

## 5. Writing rules

- Write to one person: "you".
- Aim for sentences under 20 words and paragraphs under 4 sentences.
- Explain each new term where it first appears and add it to the glossary.
- Comparisons may help once, but say where they stop being true.
- Never write "simply", "just", "obviously" or "easy".
- Show only output the simulator really prints. Copy it from there.
- State facts that may change, such as version numbers and account limits, only when needed, and link to the official page.
- Use the word Docker as a description only. See the naming rule in [01-product-spec.md](01-product-spec.md).

## 6. Before a lesson is done

- [ ] Someone who knows only the earlier lessons can follow it
- [ ] Every command in the text runs and gives the output described
- [ ] The lab's solution test passes, and a different correct route also passes
- [ ] "Break it" shows a real error message
- [ ] "Try it on your own computer" was tried on real Docker
- [ ] New terms are in the glossary
