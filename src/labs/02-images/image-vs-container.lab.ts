import { createMachine } from '@/engine';
import type { Container, Machine } from '@/engine';
import type { LabDefinition } from '../lab-types';

const LAB_ID = 'images/image-vs-container';
const FILE_PATH = '/lab.txt';

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Three containers from one image',
  createStartingMachine: (nowMs) => createMachine(LAB_ID, nowMs),
  tasks: [
    {
      id: 'two-containers',
      instruction: 'Run two containers from the image alpine. Keep both.',
      hints: [
        'Every docker run makes one new container. The commands are in the part "See it".',
        'Without a program, the container has nothing to do and stops. That is fine here.',
        'Type docker run alpine and press Enter. Do that twice.',
      ],
      isDone: ({ machine }) => startedAlpineContainers(machine).length >= 2,
    },
    {
      id: 'third-container',
      instruction: 'Run one more container from the same image, and name it third.',
      hints: [
        'The option --name gives a container the name you want.',
        'Options for docker run itself go before the name of the image.',
        'Type docker run --name third alpine and press Enter.',
      ],
      isDone: ({ machine }) => {
        const containers = startedAlpineContainers(machine);
        return containers.length >= 3 && containers.some(({ name }) => name === 'third');
      },
    },
    {
      id: 'own-file',
      instruction: `Make the file ${FILE_PATH} in one container from alpine, and not in the others.`,
      hints: [
        'A program in the container can make the file. The program touch does that.',
        'A new container is allowed. After the image comes the program, then the file.',
        `Type docker run alpine touch ${FILE_PATH} and press Enter.`,
      ],
      isDone: ({ machine }) => {
        // One that still runs may write the file in a moment.
        const finished = startedAlpineContainers(machine).filter(
          ({ status }) => status === 'exited',
        );
        return finished.length >= 2 && finished.filter(hasLabFile).length === 1;
      },
    },
  ],
  solution: [
    'docker run alpine',
    'docker run alpine',
    'docker run --name third alpine',
    `docker run alpine touch ${FILE_PATH}`,
  ],
};

/** Containers of the image that have run, whether or not they are still running. */
function startedAlpineContainers(machine: Machine): Container[] {
  return Object.values(machine.containers).filter(
    ({ imageId, startedAtMs }) =>
      startedAtMs !== null &&
      machine.images[imageId]?.tags.some((tag) => tag.startsWith('alpine:')) === true,
  );
}

function hasLabFile({ writableLayer }: Container): boolean {
  return writableLayer[FILE_PATH]?.kind === 'file';
}
