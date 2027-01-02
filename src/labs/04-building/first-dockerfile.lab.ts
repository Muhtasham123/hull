import type { Container, Image, Machine } from '@/engine';
import { addFiles } from '../add-files';
import type { LabDefinition, LabProgress } from '../lab-types';
import { prepareMachine } from '../prepare-machine';
import { isFrom } from '../read-machine';

const LAB_ID = 'building/first-dockerfile';
const IMAGE_NAME = 'shop:1.0';
const APP_PATH = '/home/student/shop/server.js';
/** The app writes this for every request, so the log shows that somebody got an answer. */
const REQUEST_LOG = 'A visitor asked for';
const MINUTE_MS = 60_000;

/** "hello" belongs to the text of the lesson, and "shop" to the tasks. */
const STARTING_FILES = {
  'hello/server.js': [
    'const http = require("node:http");',
    '',
    'const server = http.createServer((request, response) => {',
    '  response.end("Hello from my image\\n");',
    '});',
    '',
    'server.listen(3000, () => console.log("Listening on port 3000"));',
  ],
  'hello/Dockerfile': [
    'FROM node:24-alpine',
    'WORKDIR /app',
    'COPY server.js .',
    'CMD ["node", "server.js"]',
  ],
  'shop/server.js': [
    'const http = require("node:http");',
    '',
    'const server = http.createServer((request, response) => {',
    `  console.log("${REQUEST_LOG} " + request.url);`,
    '  response.end("The shop is open\\n");',
    '});',
    '',
    'server.listen(4000, () => console.log("The shop listens on port 4000"));',
  ],
  'shop/package.json': ['{', '  "name": "shop",', '  "version": "1.0.0"', '}'],
};

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Package the shop',
  createStartingMachine: (nowMs) => {
    const machine = prepareMachine(LAB_ID, nowMs, {
      lines: ['docker pull node:24-alpine', 'mkdir hello shop'],
      stepMs: MINUTE_MS,
    });
    return addFiles(machine, nowMs, STARTING_FILES);
  },
  tasks: [
    {
      id: 'build-image',
      instruction: `The folder shop has a Node.js app in server.js, but no Dockerfile. Write one, and build an image named ${IMAGE_NAME} that has the app in it.`,
      hints: [
        'The Dockerfile needs the same four instructions as the one in the folder hello. Make it with the Editor tab, or with nano shop/Dockerfile.',
        'The four lines are: FROM node:24-alpine, then WORKDIR /app, then COPY server.js . and then CMD ["node", "server.js"]. Save the file as shop/Dockerfile.',
        `Go to your home folder with cd, type docker build -t ${IMAGE_NAME} shop and press Enter.`,
      ],
      isDone: isAppInImage,
    },
    {
      id: 'run-app',
      instruction: `Start a container from ${IMAGE_NAME}, and publish the port of the app on a free port of your computer.`,
      hints: [
        'The last line of shop/server.js says on which port the app listens. It is not 3000.',
        'If the container stops at once, look at the last line of your Dockerfile. CMD has to start the app. Build again after a change.',
        `Type docker run -d --name shop -p 8081:4000 ${IMAGE_NAME} and press Enter.`,
      ],
      isDone: ({ machine }) => listReachableShops(machine).length > 0,
    },
    {
      id: 'get-answer',
      instruction: 'Get the answer of the shop with curl, through the port you published.',
      hints: [
        'docker ps shows the port of your computer before the arrow, in the column PORTS.',
        'If you published the app on port 8081, type curl localhost:8081 and press Enter.',
      ],
      isDone: ({ machine }) =>
        listReachableShops(machine).some(({ logs }) =>
          logs.some(({ text }) => text.startsWith(REQUEST_LOG)),
        ),
    },
  ],
  solution: [
    'cd shop',
    "echo 'FROM node:24-alpine' > Dockerfile",
    "echo 'WORKDIR /app' >> Dockerfile",
    "echo 'COPY server.js .' >> Dockerfile",
    `echo 'CMD ["node", "server.js"]' >> Dockerfile`,
    `docker build -t ${IMAGE_NAME} .`,
    `docker run -d --name shop -p 8081:4000 ${IMAGE_NAME}`,
    'curl localhost:8081',
  ],
};

/** The image has Node.js and the app. The app may be in any folder, under any name. */
function isAppInImage({ machine }: LabProgress): boolean {
  const app = machine.hostFiles[APP_PATH];
  const image = findShopImage(machine);
  if (app?.kind !== 'file' || image === undefined) {
    return false;
  }
  const hasApp = Object.values(image.built?.files ?? {}).some(
    (file) => file.kind === 'file' && file.content === app.content,
  );
  return hasApp && image.config.env['NODE_VERSION'] !== undefined;
}

function findShopImage(machine: Machine): Image | undefined {
  return Object.values(machine.images).find(({ tags }) => tags.includes(IMAGE_NAME));
}

/** Running containers of the image whose app can be reached from the student's computer. */
function listReachableShops(machine: Machine): Container[] {
  return Object.values(machine.containers).filter(
    (container) =>
      container.status === 'running' &&
      isFrom(machine, container, IMAGE_NAME) &&
      isAppPublished(container),
  );
}

/** The server is the shop, and not another app under the same name. */
function isAppPublished({ server, ports }: Container): boolean {
  return (
    server !== null &&
    server.source.includes(REQUEST_LOG) &&
    !server.isOnlyLocal &&
    ports.some(({ containerPort }) => containerPort === server.port)
  );
}
