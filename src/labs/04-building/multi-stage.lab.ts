import type { Image, Machine } from '@/engine';
import { addFiles } from '../add-files';
import type { LabDefinition } from '../lab-types';
import { prepareMachine } from '../prepare-machine';

const LAB_ID = 'building/multi-stage';
const DOCKERFILE_PATH = '/home/student/shop/Dockerfile';
const GREETING = 'The shop is open';
/** An Alpine image with the program has 17 MB, and one with the Go tools more than 400 MB. */
const LARGEST_SMALL_IMAGE_BYTES = 50_000_000;
const MINUTE_MS = 60_000;
const EARLIER_LINES = [
  'docker pull alpine:3.24',
  'docker pull golang:1.27-alpine',
  'mkdir big small lost shop',
];

const ONE_STAGE = [
  'FROM golang:1.27-alpine',
  'WORKDIR /src',
  'COPY . .',
  'RUN go build -o /usr/local/bin/app .',
  'CMD ["app"]',
];

/** "big", "small" and "lost" belong to the text of the lesson, and "shop" to the lab. */
const FILES = {
  'big/Dockerfile': ONE_STAGE,
  ...createProgram('big', 'Hello from Go'),
  'small/Dockerfile': [
    'FROM golang:1.27-alpine AS build',
    'WORKDIR /src',
    'COPY . .',
    'RUN go build -o /app .',
    '',
    'FROM alpine:3.24',
    'COPY --from=build /app /usr/local/bin/app',
    'CMD ["app"]',
  ],
  ...createProgram('small', 'Hello from Go'),
  'lost/Dockerfile': [
    'FROM golang:1.27-alpine AS build',
    'WORKDIR /src',
    'COPY . .',
    'RUN go build -o /app .',
    '',
    'FROM alpine:3.24',
    'COPY /app /usr/local/bin/app',
    'CMD ["app"]',
  ],
  ...createProgram('lost', 'Hello from Go'),
  'shop/Dockerfile': ONE_STAGE,
  ...createProgram('shop', GREETING),
};

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Make a large Go image small',
  createStartingMachine: (nowMs) =>
    addFiles(
      prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS }),
      nowMs,
      FILES,
    ),
  tasks: [
    {
      id: 'small-image',
      instruction:
        'The folder shop has a Go program, and a Dockerfile that leaves all the tools of Go in the image. Use two stages, so that the image shop is smaller than 50 MB and still has the program.',
      hints: [
        'Build the program in a first stage with a name. Start a second stage from a small image, and copy only the program into it.',
        'The first line becomes FROM golang:1.27-alpine AS build. Before CMD, add a second FROM with alpine:3.24, and a COPY with --from=build.',
        'Below the line with RUN, add FROM alpine:3.24 and COPY --from=build /usr/local/bin/app /usr/local/bin/app. Save the file, then type docker build -t shop shop.',
      ],
      isDone: ({ machine }) => listSmallImages(machine).length > 0,
    },
    {
      id: 'run-program',
      instruction: 'Show that the small image works: run a container from it, and see its message.',
      hints: [
        'The image needs no options, because CMD names the program.',
        'Type docker run shop and press Enter.',
      ],
      isDone: ({ machine }) => {
        const smallIds = listSmallImages(machine).map(({ id }) => id);
        return Object.values(machine.containers).some(
          ({ imageId, logs }) =>
            smallIds.includes(imageId) && logs.some(({ text }) => text === GREETING),
        );
      },
    },
    {
      id: 'only-first-stage',
      instruction:
        'Sometimes you need the tools, for example to look for a mistake. Build only the first stage of the same Dockerfile, as the image shop:build.',
      hints: [
        'An option of docker build names the stage where the build stops.',
        'The option is --target, and after it comes the name that you wrote after AS.',
        'Type docker build --target build -t shop:build shop and press Enter.',
      ],
      isDone: ({ machine }) =>
        countStages(machine) > 1 &&
        Object.values(machine.images).some(
          (image) => image.tags.includes('shop:build') && hasProgram(image) && !isSmall(image),
        ),
    },
  ],
  solution: [
    "echo 'FROM golang:1.27-alpine AS build' > shop/Dockerfile",
    "echo 'WORKDIR /src' >> shop/Dockerfile",
    "echo 'COPY . .' >> shop/Dockerfile",
    "echo 'RUN go build -o /app .' >> shop/Dockerfile",
    "echo 'FROM alpine:3.24' >> shop/Dockerfile",
    "echo 'COPY --from=build /app /usr/local/bin/app' >> shop/Dockerfile",
    `echo 'CMD ["app"]' >> shop/Dockerfile`,
    'docker build -t shop shop',
    'docker run shop',
    'docker build --target build -t shop:build shop',
  ],
};

function createProgram(name: string, message: string): Record<string, readonly string[]> {
  return {
    [`${name}/go.mod`]: [`module example.com/${name}`, '', 'go 1.27'],
    [`${name}/main.go`]: [
      'package main',
      '',
      'import "fmt"',
      '',
      'func main() {',
      `\tfmt.Println("${message}")`,
      '}',
    ],
  };
}

function listSmallImages(machine: Machine): Image[] {
  return Object.values(machine.images).filter(
    (image) =>
      image.tags.some((tag) => tag.startsWith('shop:')) && isSmall(image) && hasProgram(image),
  );
}

function isSmall({ diskUsageBytes }: Image): boolean {
  return diskUsageBytes < LARGEST_SMALL_IMAGE_BYTES;
}

/** A program that Go made from the code of the lab, wherever it is. */
function hasProgram({ built }: Image): boolean {
  return Object.values(built?.files ?? {}).some(
    (file) => file.kind === 'file' && file.prints?.includes(GREETING) === true,
  );
}

function countStages({ hostFiles }: Machine): number {
  const file = hostFiles[DOCKERFILE_PATH];
  const text = file?.kind === 'file' ? (file.content ?? '') : '';
  return [...text.matchAll(/^\s*FROM\s/gim)].length;
}
