import { createMachine } from '@/engine';
import type { Image, Machine } from '@/engine';
import type { LabDefinition } from '../lab-types';

const LAB_ID = 'images/layers';
const FIRST_PAIR = ['alpine:3.24', 'nginx:alpine'] as const;

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Images that share a layer',
  createStartingMachine: (nowMs) => createMachine(LAB_ID, nowMs),
  tasks: [
    {
      id: 'first-pair',
      instruction: `Have the images ${FIRST_PAIR.join(' and ')} on this computer, with the layer they share.`,
      hints: [
        'docker pull gets an image and makes no container. You need it twice.',
        `Type docker pull ${FIRST_PAIR[0]}, and then docker pull ${FIRST_PAIR[1]}.`,
      ],
      isDone: ({ machine }) => {
        const [first, second] = FIRST_PAIR.map((name) => findImage(machine, name));
        return first !== undefined && second !== undefined && shareLayer(first, second);
      },
    },
    {
      id: 'second-pair',
      instruction:
        'Get two other images that share a layer with each other, such as nginx and redis.',
      hints: [
        'Pull one image after the other. Look for "Already exists" in the second answer.',
        'Type docker pull nginx, and then docker pull redis.',
      ],
      isDone: ({ machine }) => {
        const others = Object.values(machine.images).filter(
          ({ tags }) => !FIRST_PAIR.some((name) => tags.includes(name)),
        );
        return others.some((first, index) =>
          others.slice(index + 1).some((second) => shareLayer(first, second)),
        );
      },
    },
  ],
  solution: [
    `docker pull ${FIRST_PAIR[0]}`,
    `docker pull ${FIRST_PAIR[1]}`,
    'docker pull nginx',
    'docker pull redis',
  ],
};

function findImage(machine: Machine, name: string): Image | undefined {
  return Object.values(machine.images).find(({ tags }) => tags.includes(name));
}

/** Docker stores a layer on top of the ones below it, so images share from the bottom up. */
function shareLayer(first: Image, second: Image): boolean {
  const [firstBase, secondBase] = [first, second].map(({ layers }) =>
    layers.find(({ isMetadataOnly }) => !isMetadataOnly),
  );
  return firstBase !== undefined && firstBase.digest === secondBase?.digest;
}
