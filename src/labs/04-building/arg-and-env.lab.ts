import type { Container, Image, Machine } from '@/engine';
import { addFiles } from '../add-files';
import type { LabDefinition } from '../lab-types';
import { prepareMachine } from '../prepare-machine';

const LAB_ID = 'building/arg-and-env';
const IMAGE_NAME = 'shop';
const DOCKERFILE_PATH = '/home/student/shop/Dockerfile';
const VERSION_VARIABLE = 'SHOP_VERSION';
const MINUTE_MS = 60_000;
const EARLIER_LINES = [
  'docker pull alpine',
  'docker pull node:24-alpine',
  'mkdir hello app login shop',
];

/** "hello", "app" and "login" belong to the text of the lesson, and "shop" to the lab. */
const FILES = {
  'hello/Dockerfile': [
    'FROM alpine',
    'ARG COLOR=blue',
    'ENV SIZE=large',
    'RUN echo "color: $COLOR, size: $SIZE" > /build.txt',
    'CMD ["cat", "/build.txt"]',
  ],
  'app/Dockerfile': [
    'FROM alpine',
    'ARG VERSION=1.0',
    'ENV APP_VERSION=$VERSION',
    'CMD ["sh", "-c", "echo This is version $APP_VERSION"]',
  ],
  'login/Dockerfile': [
    'FROM alpine',
    'ARG API_TOKEN',
    'RUN echo "Downloaded with the token" > /log.txt',
    'CMD ["cat", "/log.txt"]',
  ],
  'shop/Dockerfile': [
    'FROM node:24-alpine',
    'WORKDIR /app',
    'COPY server.js .',
    'ENV SHOP_VERSION=1.0',
    'EXPOSE 3000',
    'CMD ["node", "server.js"]',
  ],
  'shop/server.js': [
    'const http = require("node:http");',
    'const version = process.env.SHOP_VERSION || "unknown";',
    'const server = http.createServer((request, response) => {',
    '  console.log("Sent the page of version " + version);',
    '  response.end("Shop, version " + version + "\\n");',
    '});',
    'server.listen(3000, () => console.log("Listening on port 3000"));',
  ],
};

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Choose a version at build time',
  createStartingMachine: (nowMs) =>
    addFiles(
      prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS }),
      nowMs,
      FILES,
    ),
  tasks: [
    {
      id: 'default-version',
      instruction:
        'The version in shop/Dockerfile is fixed. Change the file so that a build can choose it, and so that it is 1.0 when nobody does. The program reads SHOP_VERSION. Build the image shop:1.0 without choosing a version.',
      hints: [
        'You need two lines: one for a value that a build can change, and one that keeps the value in the image.',
        'Above the line with ENV, add ARG VERSION=1.0. Then let ENV take its value from $VERSION.',
        'The two lines are ARG VERSION=1.0 and ENV SHOP_VERSION=$VERSION. Save the file, then type docker build -t shop:1.0 shop and press Enter.',
      ],
      isDone: ({ machine }) =>
        hasDefaultVersion(machine) &&
        listShopImages(machine).some(
          (image) => versionIn(image) === '1.0' && hasArgument(image, '1.0'),
        ),
    },
    {
      id: 'chosen-version',
      instruction:
        'Build the image shop:2.0 with the version 2.0, and leave the Dockerfile as it is now.',
      hints: [
        'An option of docker build gives a value to an ARG.',
        'The option is --build-arg, then the name of your ARG, an equals sign and the value.',
        'Type docker build --build-arg VERSION=2.0 -t shop:2.0 shop and press Enter.',
      ],
      isDone: ({ machine }) =>
        hasDefaultVersion(machine) && listShopImages(machine).some(isSecondVersion),
    },
    {
      id: 'see-version',
      instruction:
        'Run a container from shop:2.0 with the port of the server published, and get its page with curl.',
      hints: [
        'The server listens on port 3000 in the container.',
        'Type docker run -d -p 8080:3000 shop:2.0 and press Enter.',
        'Then type curl localhost:8080 and press Enter.',
      ],
      isDone: ({ machine }) =>
        hasDefaultVersion(machine) &&
        listShopImages(machine)
          .filter(isSecondVersion)
          .some((image) => containersOf(machine, image).some(hasSentSecondVersion)),
    },
  ],
  solution: [
    "echo 'FROM node:24-alpine' > shop/Dockerfile",
    "echo 'WORKDIR /app' >> shop/Dockerfile",
    "echo 'COPY server.js .' >> shop/Dockerfile",
    "echo 'ARG VERSION=1.0' >> shop/Dockerfile",
    "echo 'ENV SHOP_VERSION=$VERSION' >> shop/Dockerfile",
    "echo 'EXPOSE 3000' >> shop/Dockerfile",
    `echo 'CMD ["node", "server.js"]' >> shop/Dockerfile`,
    'docker build -t shop:1.0 shop',
    'docker build --build-arg VERSION=2.0 -t shop:2.0 shop',
    'docker run -d -p 8080:3000 shop:2.0',
    'curl localhost:8080',
  ],
};

function listShopImages(machine: Machine): Image[] {
  return Object.values(machine.images).filter(({ tags }) =>
    tags.some((tag) => tag.startsWith(`${IMAGE_NAME}:`)),
  );
}

function versionIn({ config }: Image): string | undefined {
  return config.env[VERSION_VARIABLE];
}

/** The history of an image has a line for each ARG, with the value that the build used. */
function hasArgument({ layers }: Image, value: string): boolean {
  return layers.some(
    ({ createdBy }) => createdBy.startsWith('ARG ') && createdBy.endsWith(`=${value}`),
  );
}

/** Without this, the student could write the second version into the file. */
function hasDefaultVersion(machine: Machine): boolean {
  const file = machine.hostFiles[DOCKERFILE_PATH];
  return file?.kind === 'file' && /^\s*ARG\s+\w+=["']?1\.0["']?\s*$/im.test(file.content ?? '');
}

function isSecondVersion(image: Image): boolean {
  return versionIn(image) === '2.0' && hasArgument(image, '2.0');
}

function containersOf(machine: Machine, { id }: Image): Container[] {
  return Object.values(machine.containers).filter(({ imageId }) => imageId === id);
}

/** The server writes its version into the log with each page. */
function hasSentSecondVersion({ logs }: Container): boolean {
  return logs.some(({ text }) => text === 'Sent the page of version 2.0');
}
