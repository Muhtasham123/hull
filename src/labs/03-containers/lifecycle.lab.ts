import { createMachine } from '@/engine';
import type { LabDefinition, LabProgress } from '../lab-types';
import { hasRun } from '../read-history';
import { findContainer } from '../read-machine';

const LAB_ID = 'containers/lifecycle';
const IMAGE_NAME = 'nginx:alpine';
const CONTAINER_NAME = 'box';

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'One container, every state',
  createStartingMachine: (nowMs) => createMachine(LAB_ID, nowMs),
  tasks: [
    {
      id: 'create',
      instruction: `Make a container named ${CONTAINER_NAME} from ${IMAGE_NAME}, without starting it.`,
      hints: [
        'docker run makes a container and starts it. Another command does only the first half.',
        'The option --name goes before the image, as with docker run.',
        `Type docker create --name ${CONTAINER_NAME} ${IMAGE_NAME} and press Enter.`,
      ],
      isDone: isMadeOnly,
    },
    {
      id: 'start',
      instruction: `Start ${CONTAINER_NAME}, so that docker ps lists it.`,
      hints: [
        'docker run would make another container. This one exists already.',
        `Type docker start ${CONTAINER_NAME} and press Enter.`,
      ],
      isDone: ({ machine }) => findContainer(machine, CONTAINER_NAME)?.status === 'running',
    },
    {
      id: 'stop',
      instruction: `Stop ${CONTAINER_NAME}, but keep it.`,
      hints: [
        'After this, docker ps does not list it any more, but docker ps -a does.',
        `Type docker stop ${CONTAINER_NAME} and press Enter.`,
      ],
      isDone: ({ machine }) => findContainer(machine, CONTAINER_NAME)?.status === 'exited',
    },
    {
      id: 'remove',
      instruction: `Remove ${CONTAINER_NAME}, so that docker ps -a does not list it either.`,
      hints: [
        'Docker removes a container only when it does not run.',
        `Type docker rm ${CONTAINER_NAME} and press Enter.`,
      ],
      isDone: wasRemoved,
    },
  ],
  solution: [
    `docker create --name ${CONTAINER_NAME} ${IMAGE_NAME}`,
    `docker start ${CONTAINER_NAME}`,
    `docker stop ${CONTAINER_NAME}`,
    `docker rm ${CONTAINER_NAME}`,
  ],
};

/**
 * On its way to running, a container of docker run is "created" for a moment too. So this
 * also asks for the line that made it, which is there once the line has ended.
 */
function isMadeOnly({ machine, history }: LabProgress): boolean {
  const box = findContainer(machine, CONTAINER_NAME);
  return (
    box?.status === 'created' &&
    box.exitCode === null &&
    history.some((record) =>
      hasRun(record, (words) => isDocker(words, ['create']) && namesBox(words)),
    )
  );
}

/** A removed container leaves no trace, so this needs the lines that made and removed it. */
function wasRemoved({ machine, history }: LabProgress): boolean {
  const madeAt = history.findLastIndex((record) =>
    hasRun(record, (words) => isDocker(words, ['create', 'run']) && namesBox(words)),
  );
  const isGone = findContainer(machine, CONTAINER_NAME) === undefined;
  return (
    isGone &&
    madeAt !== -1 &&
    history
      .slice(madeAt + 1)
      .some((record) => hasRun(record, (words) => isDocker(words, ['rm', 'prune'])))
  );
}

function namesBox(words: readonly string[]): boolean {
  return words.includes(CONTAINER_NAME) || words.includes(`--name=${CONTAINER_NAME}`);
}

/** "docker rm" and "docker container rm". */
function isDocker(words: readonly string[], actions: readonly string[]): boolean {
  const [program, ...others] = words;
  const action = others[0] === 'container' ? others[1] : others[0];
  return program === 'docker' && action !== undefined && actions.includes(action);
}
