import type { Container, Image, Machine } from '@/engine';
import { addExpressPackages, addFiles } from '../add-files';
import type { LabDefinition } from '../lab-types';
import { prepareMachine } from '../prepare-machine';

const LAB_ID = 'building/dockerignore';
const IMAGE_NAME = 'shop';
const NAME_VARIABLE = 'SHOP_NAME';
const SHOP_NAME = 'Corner Shop';
/** node_modules is far above this, and the code of the shop far below. */
const LARGEST_COPY_BYTES = 1_000_000;
const MINUTE_MS = 60_000;
const EARLIER_LINES = [
  'docker pull alpine',
  'docker pull node:24-alpine',
  'mkdir -p hello menu shop/logs',
];

const DOCKERFILE = [
  'FROM node:24-alpine',
  'WORKDIR /app',
  'COPY package.json .',
  'RUN npm install',
  'COPY . .',
  'CMD ["node", "server.js"]',
];

/** "hello" and "menu" belong to the text of the lesson, and "shop" to the lab. */
const FILES = {
  'hello/Dockerfile': DOCKERFILE,
  'hello/package.json': createPackageFile('hello'),
  'hello/.env': ['DB_PASSWORD=do-not-share'],
  'hello/server.js': [
    'const express = require("express");',
    'const app = express();',
    'app.get("/", (request, response) => {',
    '  response.send("Hello\\n");',
    '});',
    'app.listen(3000, () => console.log("Listening on port 3000"));',
  ],
  'menu/Dockerfile': ['FROM alpine', 'WORKDIR /app', 'COPY menu.txt .', 'CMD ["cat", "menu.txt"]'],
  'menu/menu.txt': ['Soup', 'Bread'],
  'menu/.dockerignore': ['*.txt'],
  'shop/Dockerfile': DOCKERFILE,
  'shop/package.json': createPackageFile('shop'),
  'shop/.env': [`${NAME_VARIABLE}=${SHOP_NAME}`, 'DB_PASSWORD=do-not-share'],
  'shop/logs/monday.log': ['10:02 page sent', '10:05 page sent'],
  'shop/logs/tuesday.log': ['09:41 page sent'],
  'shop/server.js': [
    'const express = require("express");',
    'const name = process.env.SHOP_NAME || "a shop without a name";',
    'const app = express();',
    'app.get("/", (request, response) => {',
    '  console.log("Sent the page of " + name);',
    '  response.send("Welcome to " + name + "\\n");',
    '});',
    'app.listen(3000, () => console.log("Listening on port 3000"));',
  ],
};

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Shrink the build context',
  createStartingMachine,
  tasks: [
    {
      id: 'no-packages',
      instruction:
        'The folder shop has an app, and also things that no image needs. Keep node_modules out of the build context, and build the image shop.',
      hints: [
        'A file with a special name in the folder shop says what Docker leaves out.',
        'The file is shop/.dockerignore. It has one name in each line. Make it in the editor, or with echo.',
        "Type echo 'node_modules' > shop/.dockerignore and then docker build -t shop shop.",
      ],
      isDone: ({ machine }) => listShopImages(machine).some(hasOnlyInstalledPackages),
    },
    {
      id: 'no-private-files',
      instruction:
        'Keep the file .env and everything in logs out of the image too, and build it again.',
      hints: [
        'Add two lines to shop/.dockerignore. Do not replace the first one.',
        'The lines are .env and logs. Build the image again afterwards.',
        "Type echo '.env' >> shop/.dockerignore and echo 'logs' >> shop/.dockerignore, then docker build -t shop shop.",
      ],
      isDone: ({ machine }) => listShopImages(machine).some(isClean),
    },
    {
      id: 'settings-at-start',
      instruction:
        'The shop still needs its name from .env. Run a container from the clean image that gets the settings of shop/.env when it starts. Publish its port, and get the page with curl.',
      hints: [
        'docker run has an option that reads variables from a file on this computer.',
        'The option is --env-file, and the server listens on port 3000 in the container.',
        'Type docker run -d -p 8080:3000 --env-file shop/.env shop and then curl localhost:8080.',
      ],
      isDone: ({ machine }) =>
        listShopImages(machine)
          .filter(isClean)
          .some((image) => containersOf(machine, image).some(hasSentName)),
    },
  ],
  solution: [
    "echo 'node_modules' > shop/.dockerignore",
    'docker build -t shop shop',
    "echo '.env' >> shop/.dockerignore",
    "echo 'logs' >> shop/.dockerignore",
    'docker build -t shop shop',
    'docker run -d -p 8080:3000 --env-file shop/.env shop',
    'curl localhost:8080',
  ],
};

/** The student ran "npm install" in both folders before, as one does while writing the app. */
function createStartingMachine(nowMs: number): Machine {
  const machine = prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS });
  return ['hello', 'shop'].reduce(
    (current, folder) => addExpressPackages(current, nowMs, folder),
    addFiles(machine, nowMs, FILES),
  );
}

function createPackageFile(name: string): string[] {
  return [
    '{',
    `  "name": "${name}",`,
    '  "version": "1.0.0",',
    '  "dependencies": {',
    '    "express": "^5.1.0"',
    '  }',
    '}',
  ];
}

/** Images with the app of the lab, in any directory. */
function listShopImages(machine: Machine): Image[] {
  return Object.values(machine.images).filter(
    (image) =>
      image.tags.some((tag) => tag.startsWith(`${IMAGE_NAME}:`)) &&
      listFiles(image).some(
        ([path, file]) =>
          path.endsWith('/server.js') &&
          file.kind === 'file' &&
          file.content?.includes(NAME_VARIABLE) === true,
      ),
  );
}

function listFiles({ built }: Image) {
  return Object.entries(built?.files ?? {});
}

function hasPath(image: Image, pattern: RegExp): boolean {
  return listFiles(image).some(([path, { kind }]) => kind !== 'deleted' && pattern.test(path));
}

/** The app has its packages, and they came from "npm install" and not from a COPY. */
function hasOnlyInstalledPackages(image: Image): boolean {
  const copies = image.layers.filter(({ createdBy }) => createdBy.startsWith('COPY'));
  return (
    hasPath(image, /\/node_modules\/express$/) &&
    copies.every(({ sizeBytes }) => sizeBytes < LARGEST_COPY_BYTES)
  );
}

function isClean(image: Image): boolean {
  return hasOnlyInstalledPackages(image) && !hasPath(image, /\/\.env$|\.log$/);
}

function containersOf(machine: Machine, { id }: Image): Container[] {
  return Object.values(machine.containers).filter(({ imageId }) => imageId === id);
}

/** The server writes the name into its log with each page. */
function hasSentName({ logs }: Container): boolean {
  return logs.some(({ text }) => text === `Sent the page of ${SHOP_NAME}`);
}
