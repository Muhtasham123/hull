import type { Container, Image, Machine } from '@/engine';
import { addFiles } from '../add-files';
import type { LabDefinition } from '../lab-types';
import { prepareMachine } from '../prepare-machine';

const LAB_ID = 'building/instructions';
const IMAGE_NAME = 'shop';
const APP_PATH = '/app/server.js';
const APP_PORT = 3000;
const NAME_VARIABLE = 'SHOP_NAME';
const MINUTE_MS = 60_000;
/** The base image is here already, so that a build shows little more than its own steps. */
const EARLIER_LINES = ['docker pull node:24-alpine', 'mkdir hello fresh shop'];

/** The folders "hello" and "fresh" belong to the text of the lesson, and "shop" to the lab. */
const FILES = {
  'hello/server.js': [
    'const http = require("node:http");',
    'const server = http.createServer((request, response) => {',
    '  response.end(process.env.GREETING + "\\n");',
    '});',
    'server.listen(3000, () => console.log("Listening on port 3000"));',
  ],
  'hello/Dockerfile': [
    'FROM node:24-alpine',
    'WORKDIR /app',
    'COPY server.js .',
    'RUN echo "Made by a build" > about.txt',
    'ENV GREETING="Hello from ENV"',
    'EXPOSE 3000',
    'CMD ["node", "server.js"]',
  ],
  'fresh/Dockerfile': [
    'FROM node:24-alpine',
    'RUN cd /tmp',
    'RUN pwd',
    'RUN export COLOR=blue',
    'RUN echo "The color is ($COLOR)"',
    'RUN cd /tmp && pwd',
  ],
  'shop/server.js': [
    'const http = require("node:http");',
    'const name = process.env.SHOP_NAME || "a shop without a name";',
    'const server = http.createServer((request, response) => {',
    '  console.log("Sent the page of " + name);',
    '  response.end("Welcome to " + name + "\\n");',
    '});',
    'server.listen(3000, () => console.log("Listening on port 3000"));',
  ],
  'shop/Dockerfile': [
    'FROM node:24-alpin',
    'RUN mkdir /app && cd /app',
    'COPY sever.js .',
    'RUN export SHOP_NAME="Corner Shop"',
    'EXPOSE 3000',
    'CMD ["node", "/app/server.js"]',
  ],
};

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'A Dockerfile with four mistakes',
  createStartingMachine: (nowMs) =>
    addFiles(
      prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS }),
      nowMs,
      FILES,
    ),
  tasks: [
    {
      id: 'build-image',
      instruction:
        'The folder shop has a web server and a Dockerfile. Two mistakes stop the build. Correct them, and build an image named shop that has server.js in it.',
      hints: [
        'Build it with docker build -t shop shop. The arrows >>> in the error point at the line.',
        'Compare the name of the base image, and the name of the copied file, with the real names. ls shop lists the files.',
        'Line 1 must be FROM node:24-alpine, and line 3 must be COPY server.js . Save the file and build again.',
      ],
      isDone: ({ machine }) => listShopImages(machine).some(hasApp),
    },
    {
      id: 'start-app',
      instruction:
        'Now the image builds, but its container stops at once. Correct the third mistake, so that server.js is in /app. Build again, and get a container from shop that keeps running.',
      hints: [
        'docker run --rm shop shows the error. Which file does node look for, and where did COPY put it?',
        'The cd in a RUN ends with that RUN. One instruction sets the directory for all the lines below it.',
        'Write WORKDIR /app in place of the line RUN mkdir /app && cd /app. Then type docker build -t shop shop and docker run -d -p 8080:3000 shop.',
      ],
      isDone: ({ machine }) =>
        listServers(machine).some(({ image }) => image.built?.files[APP_PATH]?.kind === 'file'),
    },
    {
      id: 'keep-variable',
      instruction:
        'The server does not know the name of the shop. Correct the fourth mistake, so that the image itself has the variable SHOP_NAME, and build again.',
      hints: [
        'A variable from export is gone when its RUN ends.',
        'One instruction puts a variable into the image, for the next lines and for every container.',
        'Write ENV SHOP_NAME="Corner Shop" in place of the line with export. Then type docker build -t shop shop.',
      ],
      isDone: ({ machine }) =>
        listShopImages(machine).some((image) => hasApp(image) && nameIn(image) !== ''),
    },
    {
      id: 'reach-app',
      instruction:
        'Run a container from the corrected image, with the port of the server published on 8080. Get its page with curl, with the name of the shop in it.',
      hints: [
        'A running container keeps its old image. Look for it with docker ps, and remove it with docker rm -f and its name.',
        'EXPOSE opens nothing. The option -p does: first the port of this computer, then the port of the server.',
        'Type docker run -d -p 8080:3000 shop and then curl localhost:8080.',
      ],
      isDone: ({ machine }) => listServers(machine).some(hasSentName),
    },
  ],
  solution: [
    "echo 'FROM node:24-alpine' > shop/Dockerfile",
    "echo 'WORKDIR /app' >> shop/Dockerfile",
    "echo 'COPY server.js .' >> shop/Dockerfile",
    `echo 'ENV SHOP_NAME="Corner Shop"' >> shop/Dockerfile`,
    "echo 'EXPOSE 3000' >> shop/Dockerfile",
    `echo 'CMD ["node", "/app/server.js"]' >> shop/Dockerfile`,
    'docker build -t shop shop',
    'docker run -d -p 8080:3000 shop',
    'curl localhost:8080',
  ],
};

interface RunningServer {
  container: Container;
  image: Image;
}

function listShopImages(machine: Machine): Image[] {
  return Object.values(machine.images).filter(({ tags }) =>
    tags.some((tag) => tag.startsWith(`${IMAGE_NAME}:`)),
  );
}

/** The server of the lab is in the image, in any directory. */
function hasApp({ built }: Image): boolean {
  return Object.entries(built?.files ?? {}).some(
    ([path, file]) =>
      path.endsWith('/server.js') && file.kind === 'file' && file.content?.includes(NAME_VARIABLE),
  );
}

function nameIn({ config }: Image): string {
  return (config.env[NAME_VARIABLE] ?? '').trim();
}

/** Containers from the image in which the web server itself is running, and not another program. */
function listServers(machine: Machine): RunningServer[] {
  return listShopImages(machine)
    .filter(hasApp)
    .flatMap((image) =>
      Object.values(machine.containers)
        .filter(
          ({ imageId, status, server }) =>
            imageId === image.id && status === 'running' && server !== null,
        )
        .map((container) => ({ container, image })),
    );
}

/** The server writes the name into its log with each page. The name has to come from the image. */
function hasSentName({ container, image }: RunningServer): boolean {
  const name = nameIn(image);
  return (
    name !== '' &&
    container.ports.some(({ containerPort }) => containerPort === APP_PORT) &&
    container.logs.some(({ text }) => text === `Sent the page of ${name}`)
  );
}
