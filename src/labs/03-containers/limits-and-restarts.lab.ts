import type { LabDefinition } from '../lab-types';
import { prepareMachine } from '../prepare-machine';
import { findContainer, isFrom } from '../read-machine';

const LAB_ID = 'containers/limits-and-restarts';
const ANSWER_FILE = '/home/student/memory.txt';
const WEB_IMAGE = 'nginx:alpine';
const MINUTE_MS = 60_000;
/** Both containers show 137. Only "evening" used too much memory. */
const EARLIER_LINES = [
  `docker pull ${WEB_IMAGE}`,
  'docker run -d --name morning --memory 64m alpine sleep 3600',
  'docker kill morning',
  'docker run -d --name evening --memory 64m alpine tail /dev/zero',
];

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Prove why a container was killed',
  createStartingMachine: (nowMs) =>
    prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS }),
  tasks: [
    {
      id: 'watch',
      instruction:
        'Run a container named greedy from alpine that uses more memory than it may, and watch what the kernel does.',
      hints: [
        'The program tail /dev/zero fills the memory. Without a limit it is not allowed here.',
        'The option --memory sets the limit, for example 64m. It goes before the image.',
        'Type docker run --name greedy --memory 64m alpine tail /dev/zero and press Enter.',
      ],
      isDone: ({ machine }) => findContainer(machine, 'greedy')?.isOomKilled === true,
    },
    {
      id: 'prove',
      instruction:
        'The containers morning and evening both show 137. Only one of them was ended because of its memory. Write its name into memory.txt in your home directory.',
      hints: [
        'The exit code is the same, so it proves nothing. The field OOMKilled tells them apart.',
        "docker inspect --format '{{.State.OOMKilled}}' morning prints true or false. Ask the other one too.",
        'Type echo evening > memory.txt and press Enter.',
      ],
      isDone: ({ machine }) => {
        const file = machine.hostFiles[ANSWER_FILE];
        return file?.kind === 'file' && /^evening\W*$/i.test((file.content ?? '').trim());
      },
    },
    {
      id: 'safe-site',
      instruction: `Run ${WEB_IMAGE} in a container named site. It may use 128 MB of memory at most. Docker starts it again by itself, but never after you have stopped it yourself.`,
      hints: [
        'You need two options: --memory for the limit, and --restart for the rule.',
        'always starts a container again when Docker itself restarts, even if you had stopped it. unless-stopped does not.',
        `Type docker run -d --name site --memory 128m --restart unless-stopped ${WEB_IMAGE} and press Enter.`,
      ],
      isDone: ({ machine }) => {
        const site = findContainer(machine, 'site');
        return (
          site?.status === 'running' &&
          isFrom(machine, site, WEB_IMAGE) &&
          site.limits.memoryBytes === 128 * 1024 * 1024 &&
          site.restartPolicy.kind === 'unless-stopped'
        );
      },
    },
  ],
  solution: [
    'docker run --name greedy --memory 64m alpine tail /dev/zero',
    "docker inspect --format '{{.State.OOMKilled}}' morning",
    "docker inspect --format '{{.State.OOMKilled}}' evening",
    'echo evening > memory.txt',
    `docker run -d --name site --memory 128m --restart unless-stopped ${WEB_IMAGE}`,
  ],
};
