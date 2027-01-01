import type { FileEntry } from '@/engine';
import type { LabDefinition, LabProgress } from '../lab-types';
import { prepareMachine } from '../prepare-machine';
import { findContainer } from '../read-machine';

const LAB_ID = 'containers/files';
const CONFIG_PATH = '/etc/nginx/conf.d/default.conf';
const PAGE_PATH = '/usr/share/nginx/html/index.html';
const CONFIG_COPY = '/home/student/shop.conf';
const MINUTE_MS = 60_000;
const EARLIER_LINES = ['docker pull alpine', 'docker run -d --name shop -p 8080:80 nginx:alpine'];

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Take a file out, and put a page in',
  createStartingMachine: (nowMs) =>
    prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS }),
  tasks: [
    {
      id: 'take-config',
      instruction: `The web server in the container shop reads its settings from ${CONFIG_PATH}. Copy this file to your home directory, under the name shop.conf.`,
      hints: [
        'docker cp has two places after it: first from where, then to where.',
        'A place in a container has the name of the container, a colon and the path.',
        `Type docker cp shop:${CONFIG_PATH} shop.conf and press Enter.`,
      ],
      isDone: hasConfigCopy,
    },
    {
      id: 'put-page',
      instruction: `Write a page of your own on this computer, and copy it into shop as ${PAGE_PATH}. Then get it with curl.`,
      hints: [
        "echo '<h1>Open today</h1>' > index.html writes a page on this computer.",
        `Now the computer comes first: docker cp index.html shop:${PAGE_PATH}`,
        'shop has port 8080 of this computer. Type curl localhost:8080 and press Enter.',
      ],
      isDone: isOwnPageSent,
    },
  ],
  solution: [
    `docker cp shop:${CONFIG_PATH} shop.conf`,
    "echo '<h1>Open today</h1>' > index.html",
    `docker cp index.html shop:${PAGE_PATH}`,
    'curl localhost:8080',
  ],
};

/** The copy has the text of the file in the container, as it was at the start of the lab. */
function hasConfigCopy({ machine, startingMachine }: LabProgress): boolean {
  const original = textOf(findContainer(startingMachine, 'shop')?.writableLayer[CONFIG_PATH]);
  return original !== null && textOf(machine.hostFiles[CONFIG_COPY]) === original;
}

/**
 * The page in the container is one of the files of this computer, and nginx has sent it. A copy
 * keeps the time of the file it was made from, so the size in the log tells the two pages apart.
 */
function isOwnPageSent({ machine }: LabProgress): boolean {
  const shop = findContainer(machine, 'shop');
  const page = shop?.writableLayer[PAGE_PATH];
  const text = textOf(page);
  if (shop === undefined || page?.kind !== 'file' || text === null || text.trim() === '') {
    return false;
  }
  const isFromComputer = Object.values(machine.hostFiles).some((file) => textOf(file) === text);
  const sent = `"GET / HTTP/1.1" 200 ${String(page.sizeBytes)} `;
  return isFromComputer && shop.logs.some((line) => line.text.includes(sent));
}

function textOf(file: FileEntry | undefined): string | null {
  return file?.kind === 'file' ? file.content : null;
}
