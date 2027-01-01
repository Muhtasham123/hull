import { createMachine } from '@/engine';
import type { Image, Machine } from '@/engine';
import type { LabDefinition } from '../lab-types';

const LAB_ID = 'images/tags-and-digests';
const FIRST_NAME = 'nginx:alpine';
const OWN_NAME = 'my-web:v1';

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'One image, two names',
  createStartingMachine: (nowMs) => createMachine(LAB_ID, nowMs),
  tasks: [
    {
      id: 'second-name',
      instruction: `Give the image ${FIRST_NAME} a second name: ${OWN_NAME}.`,
      hints: [
        'The image has to be on this computer first.',
        'docker tag takes the name the image has, and then the new name.',
        `Type docker pull ${FIRST_NAME}, and then docker tag ${FIRST_NAME} ${OWN_NAME}.`,
      ],
      isDone: ({ machine }) => {
        const image = findImage(machine, FIRST_NAME);
        return image?.tags.includes(OWN_NAME) === true;
      },
    },
    {
      id: 'move-name',
      instruction: `Move the name ${OWN_NAME} to another image, for example nginx:latest. Keep ${FIRST_NAME}.`,
      hints: [
        'A name can belong to only one image. Giving it to another image moves it.',
        `Get the other image with docker pull nginx. Then tag it as ${OWN_NAME}.`,
        `Type docker tag nginx ${OWN_NAME} and press Enter.`,
      ],
      isDone: ({ machine }) => {
        const first = findImage(machine, FIRST_NAME);
        const named = findImage(machine, OWN_NAME);
        return first !== undefined && named !== undefined && first.id !== named.id;
      },
    },
  ],
  solution: [
    `docker pull ${FIRST_NAME}`,
    `docker tag ${FIRST_NAME} ${OWN_NAME}`,
    'docker pull nginx',
    `docker tag nginx ${OWN_NAME}`,
  ],
};

function findImage(machine: Machine, name: string): Image | undefined {
  return Object.values(machine.images).find(({ tags }) => tags.includes(name));
}
