import type { FileEntry } from '@/engine';
import type { LabDefinition } from '../lab-types';
import { prepareMachine } from '../prepare-machine';
import { findContainer, isFrom } from '../read-machine';

const LAB_ID = 'containers/environment';
const MINUTE_MS = 60_000;
const DATABASE_IMAGE = 'postgres:17-alpine';
const WEB_IMAGE = 'nginx:alpine';
const SETTINGS_FILE = '/home/student/site.env';
/** What happened on this computer before. Nobody gave the database a password. */
const EARLIER_LINES = [
  'docker pull alpine',
  "echo 'COLOR=blue' > site.env",
  "echo 'SIZE=large' >> site.env",
  `docker run -d --name store ${DATABASE_IMAGE}`,
];

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Give a container the settings it needs',
  createStartingMachine: (nowMs) =>
    prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS }),
  tasks: [
    {
      id: 'fix-database',
      instruction: `The container store stops at every start. Find out why, and make a container named store from ${DATABASE_IMAGE} that keeps running.`,
      hints: [
        'docker logs store shows what the database is missing.',
        'A container cannot get a new variable. Remove the old one with docker rm store, and make it again.',
        `Type docker run -d --name store -e POSTGRES_PASSWORD=secret ${DATABASE_IMAGE} and press Enter.`,
      ],
      isDone: ({ machine }) => {
        const store = findContainer(machine, 'store');
        return (
          store?.status === 'running' &&
          // Without a password it runs for a moment too, but its end is already planned.
          store.plannedExit === null &&
          isFrom(machine, store, DATABASE_IMAGE)
        );
      },
    },
    {
      id: 'mix-settings',
      instruction: `The file site.env in your home directory has two settings. Run a container named site from ${WEB_IMAGE} with the SIZE from that file, but with the COLOR red. Do not change the file.`,
      hints: [
        'cat site.env shows the two settings. The option --env-file gives both to a container.',
        'When -e and --env-file set the same variable, -e wins. Both options go before the image.',
        `Type docker run -d --name site --env-file site.env -e COLOR=red ${WEB_IMAGE} and press Enter.`,
      ],
      isDone: ({ machine, startingMachine }) => {
        const site = findContainer(machine, 'site');
        return (
          site?.status === 'running' &&
          isFrom(machine, site, WEB_IMAGE) &&
          site.env['COLOR'] === 'red' &&
          site.env['SIZE'] === 'large' &&
          contentOf(machine.hostFiles[SETTINGS_FILE]) ===
            contentOf(startingMachine.hostFiles[SETTINGS_FILE])
        );
      },
    },
  ],
  solution: [
    'docker logs store',
    'docker rm store',
    `docker run -d --name store -e POSTGRES_PASSWORD=secret ${DATABASE_IMAGE}`,
    'cat site.env',
    `docker run -d --name site --env-file site.env -e COLOR=red ${WEB_IMAGE}`,
  ],
};

function contentOf(file: FileEntry | undefined): string | null {
  return file?.kind === 'file' ? file.content : null;
}
