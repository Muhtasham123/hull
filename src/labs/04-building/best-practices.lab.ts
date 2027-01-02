import type { Container, Image, Machine } from '@/engine';
import { addExpressPackages, addFiles } from '../add-files';
import type { LabDefinition } from '../lab-types';
import { prepareMachine } from '../prepare-machine';

const LAB_ID = 'building/best-practices';
const IMAGE_NAME = 'shop';
const SMALL_BASE = 'node:24-alpine';
const SENT_PAGE = 'Sent the page of the shop';
const MINUTE_MS = 60_000;
const EARLIER_LINES = [
  'docker pull alpine',
  'docker pull alpine:3.24',
  'docker pull node:24-slim',
  'docker pull node:24-alpine',
  'mkdir poor good early shop',
];

const POOR_DOCKERFILE = [
  'FROM node:24-slim',
  'WORKDIR /app',
  'COPY . .',
  'RUN npm install',
  'EXPOSE 3000',
  'CMD ["node", "server.js"]',
];
const IGNORED = ['node_modules', '.env'];

/** "poor", "good" and "early" belong to the text of the lesson, and "shop" to the lab. */
const FILES = {
  'poor/Dockerfile': POOR_DOCKERFILE,
  ...createApp('hello', 'poor'),
  'good/Dockerfile': [
    'FROM node:24-alpine',
    'WORKDIR /app',
    'COPY package.json .',
    'RUN npm install',
    'COPY . .',
    'USER node',
    'EXPOSE 3000',
    'CMD ["node", "server.js"]',
  ],
  'good/.dockerignore': IGNORED,
  ...createApp('hello', 'good'),
  'early/Dockerfile': [
    'FROM node:24-alpine',
    'WORKDIR /app',
    'USER node',
    'COPY package.json .',
    'RUN npm install',
    'COPY . .',
    'CMD ["node", "server.js"]',
  ],
  'early/.dockerignore': IGNORED,
  ...createApp('hello', 'early'),
  'shop/Dockerfile': POOR_DOCKERFILE,
  ...createApp('shop', 'shop'),
};

/** Each point of the lesson, as a question about a finished image. */
const CHECKS = {
  /** The base image is the small one, whose tag also names the version of Node.js. */
  hasSmallBase: (image: Image, startingMachine: Machine): boolean =>
    image.built?.baseImageId === findImageId(startingMachine, SMALL_BASE),
  hasGoodOrder,
  hasNoPrivateFiles: (image: Image, startingMachine: Machine): boolean =>
    !hasPath(image, /\/\.env$/) && !listSteps(image, startingMachine).some(isLargeCopy),
  hasOwnUser: ({ config }: Image): boolean => !/^(?:root|0)?(?::|$)/.test(config.user),
};

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Improve a poor Dockerfile',
  createStartingMachine,
  tasks: [
    {
      id: 'small-base',
      instruction:
        'The Dockerfile in the folder shop works, but it is poor. Improve it point by point, and build the image shop after each change. First: start from a small base image whose tag names the version.',
      hints: [
        'docker images shows two images of Node.js on this computer. Which one is smaller?',
        'Open shop/Dockerfile in the editor. The first line becomes FROM node:24-alpine.',
        'Save the file, type docker build -t shop shop and press Enter.',
      ],
      isDone: ({ machine, startingMachine }) =>
        listShopImages(machine).some((image) => CHECKS.hasSmallBase(image, startingMachine)),
    },
    {
      id: 'good-order',
      instruction: 'Order the lines so that new code does not install the packages again.',
      hints: [
        'npm install needs only package.json. The rest of the files can come later.',
        'Above RUN npm install, copy only package.json. Move COPY . . below it.',
        'The lines are COPY package.json ., RUN npm install, COPY . . in this order. Save the file and build shop again.',
      ],
      isDone: ({ machine, startingMachine }) =>
        listShopImages(machine).some((image) => CHECKS.hasGoodOrder(image, startingMachine)),
    },
    {
      id: 'private-files',
      instruction: 'Keep .env and the node_modules of this computer out of the image.',
      hints: [
        'A file in the folder shop says what docker build leaves out.',
        'Make the file shop/.dockerignore with two lines: node_modules and .env.',
        "Type echo 'node_modules' > shop/.dockerignore and echo '.env' >> shop/.dockerignore, then build shop again.",
      ],
      isDone: ({ machine, startingMachine }) =>
        listShopImages(machine).some((image) => CHECKS.hasNoPrivateFiles(image, startingMachine)),
    },
    {
      id: 'own-user',
      instruction: 'Let the program run as a user that is not root.',
      hints: [
        'The image of Node.js already has a user for this. Its name is node.',
        'The instruction is USER. It must come after npm install, which writes into the folder of root.',
        'Write USER node in a line above CMD. Save the file and build shop again.',
      ],
      isDone: ({ machine }) => listShopImages(machine).some(CHECKS.hasOwnUser),
    },
    {
      id: 'all-together',
      instruction:
        'Give the finished image a fixed version: build it as shop:1.0. It must pass all four points at once. Run it with its port published, and get the page with curl.',
      hints: [
        'The tag comes after the name of the image, with a colon between them.',
        'Type docker build -t shop:1.0 shop and then docker run -d -p 8080:3000 shop:1.0.',
        'Then type curl localhost:8080. If the task is still open, read the first four tasks again and look at shop/Dockerfile.',
      ],
      isDone: ({ machine, startingMachine }) =>
        listShopImages(machine)
          .filter((image) => hasFixedTag(image) && passesAll(image, startingMachine))
          .some((image) => containersOf(machine, image).some(hasSentPage)),
    },
  ],
  solution: [
    "echo 'FROM node:24-alpine' > shop/Dockerfile",
    "echo 'WORKDIR /app' >> shop/Dockerfile",
    "echo 'COPY package.json .' >> shop/Dockerfile",
    "echo 'RUN npm install' >> shop/Dockerfile",
    "echo 'COPY . .' >> shop/Dockerfile",
    "echo 'USER node' >> shop/Dockerfile",
    "echo 'EXPOSE 3000' >> shop/Dockerfile",
    `echo 'CMD ["node", "server.js"]' >> shop/Dockerfile`,
    "echo 'node_modules' > shop/.dockerignore",
    "echo '.env' >> shop/.dockerignore",
    'docker build -t shop:1.0 shop',
    'docker run -d -p 8080:3000 shop:1.0',
    'curl localhost:8080',
  ],
};

/** The student ran "npm install" in the folders before, as one does while writing the app. */
function createStartingMachine(nowMs: number): Machine {
  const machine = prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS });
  return ['poor', 'good', 'early', 'shop'].reduce(
    (current, folder) => addExpressPackages(current, nowMs, folder),
    addFiles(machine, nowMs, FILES),
  );
}

function createApp(name: string, folder: string): Record<string, readonly string[]> {
  return {
    [`${folder}/.env`]: ['DB_PASSWORD=do-not-share'],
    [`${folder}/package.json`]: [
      '{',
      `  "name": "${name}",`,
      '  "version": "1.0.0",',
      '  "dependencies": {',
      '    "express": "^5.1.0"',
      '  }',
      '}',
    ],
    [`${folder}/server.js`]: [
      'const express = require("express");',
      'const app = express();',
      'app.get("/", (request, response) => {',
      `  console.log("Sent the page of the ${name}");`,
      `  response.send("Welcome to the ${name}\\n");`,
      '});',
      'app.listen(3000, () => console.log("Listening on port 3000"));',
    ],
  };
}

/** Images with the app of the lab and its packages, in any directory. */
function listShopImages(machine: Machine): Image[] {
  return Object.values(machine.images).filter(
    (image) =>
      image.tags.some((tag) => tag.startsWith(`${IMAGE_NAME}:`)) &&
      hasPath(image, /\/node_modules\/express$/) &&
      Object.values(image.built?.files ?? {}).some(
        (file) => file.kind === 'file' && file.content?.includes(SENT_PAGE) === true,
      ),
  );
}

function hasPath({ built }: Image, pattern: RegExp): boolean {
  return Object.entries(built?.files ?? {}).some(
    ([path, { kind }]) => kind !== 'deleted' && pattern.test(path),
  );
}

interface ImageStep {
  text: string;
  sizeBytes: number;
}

/** What the Dockerfile of the student did, without the steps that made the base image. */
function listSteps({ layers, built }: Image, { images }: Machine): ImageStep[] {
  const base = images[built?.baseImageId ?? ''];
  return layers
    .slice(base?.layers.length ?? 0)
    .map(({ createdBy, sizeBytes }) => ({ text: createdBy, sizeBytes }));
}

/** Nothing but the list of packages may be copied before they are installed. */
function hasGoodOrder(image: Image, startingMachine: Machine): boolean {
  const texts = listSteps(image, startingMachine).map(({ text }) => text);
  const install = texts.findLastIndex((text) => /^RUN .*\bnpm (?:install|ci|i)\b/.test(text));
  const copies = texts
    .map((text, index) => ({ text, index }))
    .filter(({ text }) => /^(?:COPY|ADD) /.test(text));
  const early = copies.filter(({ index }) => index < install);
  return install !== -1 && copies.length > early.length && early.every(copiesOnlyPackageFiles);
}

/** True for "COPY package.json ." and "COPY package*.json ./". */
function copiesOnlyPackageFiles({ text }: { text: string }): boolean {
  const [instruction = ''] = text.split(' # ');
  const sources = instruction
    .split(/\s+/)
    .slice(1, -1)
    .filter((word) => !word.startsWith('--'));
  return sources.every((source) => /^(?:\.?\/)?package[^/]*\.json$/.test(source));
}

/** node_modules has more than 4 MB, and the code only a few kilobytes. */
function isLargeCopy({ text, sizeBytes }: ImageStep): boolean {
  return text.startsWith('COPY') && sizeBytes > 1_000_000;
}

function passesAll(image: Image, startingMachine: Machine): boolean {
  return Object.values(CHECKS).every((check) => check(image, startingMachine));
}

function hasFixedTag({ tags }: Image): boolean {
  return tags.some((tag) => tag.startsWith(`${IMAGE_NAME}:`) && !tag.endsWith(':latest'));
}

function findImageId({ images }: Machine, tag: string): string | undefined {
  return Object.values(images).find(({ tags }) => tags.includes(tag))?.id;
}

function containersOf(machine: Machine, { id }: Image): Container[] {
  return Object.values(machine.containers).filter(({ imageId }) => imageId === id);
}

/** The server writes a line into its log with each page. */
function hasSentPage({ logs }: Container): boolean {
  return logs.some(({ text }) => text === SENT_PAGE);
}
