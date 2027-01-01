import { applyEvents, createMachine, planLine } from '@/engine';
import type { Machine } from '@/engine';
import type { LabDefinition } from '../lab-types';

const LAB_ID = 'images/cleanup';
const IMAGE_NAME = 'nginx:alpine';
const CONTAINER_NAME = 'old-site';
const HOUR_MS = 3_600_000;
/** What somebody did on this computer some hours ago. */
const EARLIER_LINES = [
  `docker run -d --name ${CONTAINER_NAME} ${IMAGE_NAME}`,
  `docker stop ${CONTAINER_NAME}`,
  'docker pull busybox',
  'docker pull hello-world',
  // The image of alpine loses its only name to another image, and stays without one.
  'docker pull alpine',
  'docker tag alpine tool:1',
  'docker rmi alpine',
  'docker tag busybox tool:1',
  'docker rmi tool:1',
];

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Remove an image that is in use',
  createStartingMachine,
  tasks: [
    {
      id: 'remove-container',
      instruction: `A stopped container still uses the image ${IMAGE_NAME}. Find it and remove it.`,
      hints: [
        'docker ps -a lists all containers, also the stopped ones. Look at the column IMAGE.',
        'docker rm removes a stopped container. After it comes the name of the container.',
        `Type docker rm ${CONTAINER_NAME} and press Enter.`,
      ],
      isDone: ({ machine }) =>
        Object.values(machine.containers).every(({ name }) => name !== CONTAINER_NAME),
    },
    {
      id: 'remove-image',
      instruction: `Remove the image ${IMAGE_NAME}, so that its layers leave the disk.`,
      hints: [
        'As long as a container uses the image, Docker refuses. So the container goes first.',
        `Type docker rmi ${IMAGE_NAME} and press Enter.`,
      ],
      isDone: ({ machine }) =>
        Object.values(machine.images).every(({ tags }) => !tags.includes(IMAGE_NAME)),
    },
  ],
  solution: [`docker rm ${CONTAINER_NAME}`, `docker rmi ${IMAGE_NAME}`],
};

function createStartingMachine(nowMs: number): Machine {
  const startMs = nowMs - EARLIER_LINES.length * HOUR_MS;
  return EARLIER_LINES.reduce(
    (machine, line, index) => {
      const { steps } = planLine(line, machine, startMs + index * HOUR_MS);
      return applyEvents(
        machine,
        steps.flatMap(({ events }) => events),
      );
    },
    createMachine(LAB_ID, startMs),
  );
}
