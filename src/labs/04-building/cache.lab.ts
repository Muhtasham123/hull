import type { BuildCacheEntry, FileTree, Image, Machine } from '@/engine';
import type { LabDefinition, LabProgress } from '../lab-types';
import { prepareMachine } from '../prepare-machine';
import { addFiles } from '../add-files';

const LAB_ID = 'building/cache';
const MINUTE_MS = 60_000;
const SHOP_PACKAGE = /"name":\s*"shop"/;

const INSTALL_FIRST = [
  'FROM node:24-alpine',
  'WORKDIR /app',
  'COPY package.json .',
  'RUN npm install',
  'COPY . .',
  'CMD ["node", "server.js"]',
];
const COPY_FIRST = [
  'FROM node:24-alpine',
  'WORKDIR /app',
  'COPY . .',
  'RUN npm install',
  'CMD ["node", "server.js"]',
];

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Rebuild only one layer',
  createStartingMachine,
  tasks: [
    {
      id: 'order',
      instruction:
        'The folder shop has an app that needs express, and a Dockerfile in a bad order. Change shop/Dockerfile so that new code does not make npm install run again. Then build the image shop from it.',
      hints: [
        'npm install needs only package.json. Which file changes often, and does not have to be there yet?',
        'Open shop/Dockerfile in the editor. Above RUN npm install, copy only package.json. Move COPY . . below it.',
        'The lines are: FROM node:24-alpine, WORKDIR /app, COPY package.json ., RUN npm install, COPY . ., CMD ["node", "server.js"]. Save the file, then type docker build -t shop shop and press Enter.',
      ],
      isDone: ({ machine }) => listShopBuilds(machine).some(installsBeforeCode),
    },
    {
      id: 'one-layer',
      instruction:
        'Change something in shop/server.js and build the image shop again. Only the layer with your code may be new.',
      hints: [
        'A comment at the end of the file is enough. In the Build scene, one line must say "new layer".',
        'This adds a comment: echo "// new code" >> shop/server.js',
        'Type docker build -t shop shop and press Enter. If npm install runs again, look at the order of the lines once more.',
      ],
      isDone: isOnlyCodeNew,
    },
  ],
  solution: [
    `printf '%s\\n' ${INSTALL_FIRST.map((line) => `'${line}'`).join(' ')} > shop/Dockerfile`,
    'docker build -t shop shop',
    'echo "// new code" >> shop/server.js',
    'docker build -t shop shop',
  ],
};

/** "hello" and "slow" are for the text of the lesson, and "shop" is for the lab. */
function createStartingMachine(nowMs: number): Machine {
  const machine = prepareMachine(LAB_ID, nowMs, {
    lines: ['docker pull node:24-alpine', 'mkdir hello slow shop'],
    stepMs: MINUTE_MS,
  });
  return addFiles(machine, nowMs, {
    ...createApp('hello', INSTALL_FIRST),
    ...createApp('slow', COPY_FIRST),
    ...createApp('shop', COPY_FIRST),
  });
}

function createApp(name: string, dockerfile: readonly string[]): Record<string, readonly string[]> {
  return {
    [`${name}/Dockerfile`]: dockerfile,
    [`${name}/package.json`]: [
      '{',
      `  "name": "${name}",`,
      '  "version": "1.0.0",',
      '  "dependencies": {',
      '    "express": "^5.1.0"',
      '  }',
      '}',
    ],
    [`${name}/server.js`]: [
      'const express = require("express");',
      'const app = express();',
      'app.get("/", (request, response) => {',
      `  response.send("Hello from ${name}\\n");`,
      '});',
      'app.listen(3000, () => console.log("Listening on port 3000"));',
    ],
  };
}

/** The steps of a Dockerfile that are in an image, oldest first. */
type BuildSteps = readonly BuildCacheEntry[];

/** An image knows only its layers. The build cache knows which files each of them brought. */
function listShopBuilds(machine: Machine): BuildSteps[] {
  const entryOfDigest = new Map<string, BuildCacheEntry>();
  for (const entry of Object.values(machine.buildCache)) {
    if (entry.kind === 'step' && entry.layer !== null) {
      entryOfDigest.set(entry.layer.digest, entry);
    }
  }
  return Object.values(machine.images)
    .filter(isNamedShop)
    .map(({ layers }) => layers.flatMap(({ digest }) => entryOfDigest.get(digest) ?? []))
    .filter(hasShopPackage);
}

function isNamedShop({ tags }: Image): boolean {
  return tags.some((tag) => tag.startsWith('shop:'));
}

/** Without this, the folder of the lesson's text could be built under the name "shop". */
function hasShopPackage(steps: BuildSteps): boolean {
  return steps.some(({ files }) => SHOP_PACKAGE.test(readFile(files, '/package.json') ?? ''));
}

function installsBeforeCode(steps: BuildSteps): boolean {
  const install = steps.findIndex(hasExpress);
  const firstCode = steps.findIndex(hasCode);
  return install !== -1 && firstCode > install;
}

/**
 * All steps that one build makes get the same time, and a step from the cache keeps its older
 * time. The build cache also still has the code from before the change, although the image
 * with it is gone.
 */
function isOnlyCodeNew({ machine }: LabProgress): boolean {
  return listShopBuilds(machine).some((steps) => {
    const install = steps.find(hasExpress);
    const code = steps.find(hasCode);
    if (install === undefined || code === undefined || !installsBeforeCode(steps)) {
      return false;
    }
    const isRestOlder = steps.every((step) => step === code || step.createdAtMs < code.createdAtMs);
    return isRestOlder && hadOtherCode(machine, install, code);
  });
}

/** Other code was built on top of the same installed packages before. */
function hadOtherCode(machine: Machine, install: BuildCacheEntry, code: BuildCacheEntry): boolean {
  const text = readFile(code.files, '/server.js');
  return Object.values(machine.buildCache).some(
    (entry) =>
      entry.kind === 'step' &&
      hasCode(entry) &&
      entry.createdAtMs >= install.createdAtMs &&
      entry.createdAtMs < code.createdAtMs &&
      readFile(entry.files, '/server.js') !== text,
  );
}

function hasExpress({ files }: BuildCacheEntry): boolean {
  return Object.keys(files).some((path) => path.endsWith('/node_modules/express'));
}

function hasCode({ files }: BuildCacheEntry): boolean {
  return readFile(files, '/server.js') !== null;
}

/** The text of the first file whose path ends this way: the student may choose the folder. */
function readFile(files: FileTree, pathEnd: string): string | null {
  const [, file] = Object.entries(files).find(([path]) => path.endsWith(pathEnd)) ?? [];
  return file?.kind === 'file' ? file.content : null;
}
