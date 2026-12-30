import { createMachine } from '@/engine';
import type { Container, Machine } from '@/engine';
import type { LabDefinition } from '../lab-types';

const LAB_ID = 'foundations/first-container';

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Two containers from one image',
  createStartingMachine: (nowMs) => createMachine(LAB_ID, nowMs),
  tasks: [
    {
      id: 'first-run',
      instruction: 'Run a container from the image hello-world.',
      hints: [
        'The command is in the part "See it". Its Insert button types it for you.',
        'It starts with docker run. After that comes the name of the image.',
        'Type docker run hello-world and press Enter.',
      ],
      isDone: ({ machine }) => startedHelloContainers(machine).length >= 1,
    },
    {
      id: 'second-run',
      instruction: 'Make a second container from the same image, and keep the first one.',
      hints: [
        'One docker run makes one new container. You need one more.',
        'In the shell, press the Up arrow key. Your last command comes back.',
        'Type docker run hello-world again and press Enter.',
      ],
      isDone: ({ machine }) => startedHelloContainers(machine).length >= 2,
    },
  ],
  solution: ['docker run hello-world', 'docker run hello-world'],
};

/** Containers of the image that have run, whether or not they are still running. */
function startedHelloContainers(machine: Machine): Container[] {
  return Object.values(machine.containers).filter(
    ({ imageId, startedAtMs }) =>
      startedAtMs !== null &&
      machine.images[imageId]?.tags.some((tag) => tag.startsWith('hello-world:')) === true,
  );
}
