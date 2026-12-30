import { createMachine, HOST_KERNEL } from '@/engine';
import type { Container, Machine } from '@/engine';
import type { CommandRecord, LabDefinition, LabProgress } from '../lab-types';
import { hasRun } from '../read-history';

const LAB_ID = 'foundations/containers-vs-vms';

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'One kernel for all',
  createStartingMachine: (nowMs) => createMachine(LAB_ID, nowMs),
  tasks: [
    {
      id: 'computer-kernel',
      instruction: 'Find out which kernel the computer uses.',
      hints: [
        'The command is in the part "See it". It asks the kernel for its name and version.',
        'Type uname -a and press Enter.',
      ],
      // The answer is only printed. Nothing in the machine changes.
      isDone: ({ history }) => history.some((record) => record.isOnHost && asksForRelease(record)),
    },
    {
      id: 'container-kernel',
      instruction: 'Let a container from the image alpine report its kernel.',
      hints: [
        'Start a container that runs the same program as in the first task.',
        'After docker run comes the image, and after the image the program to run.',
        'Type docker run alpine uname -a and press Enter.',
      ],
      isDone: (progress) =>
        findReportingContainers(progress).some((container) =>
          isFromAlpine(container, progress.machine),
        ),
    },
    {
      id: 'other-image',
      instruction: 'Let a container from another image report its kernel, for example ubuntu.',
      hints: [
        'The command stays the same. Only the name of the image changes.',
        'Type docker run ubuntu uname -a and press Enter.',
      ],
      isDone: (progress) =>
        findReportingContainers(progress).some(
          (container) => !isFromAlpine(container, progress.machine),
        ),
    },
  ],
  solution: ['uname -a', 'docker run alpine uname -a', 'docker run ubuntu uname -a'],
};

/**
 * Containers that have shown the release of their kernel. A container keeps what its
 * program printed, but not what was typed into a shell inside it.
 */
function findReportingContainers({ machine, history }: LabProgress): Container[] {
  const session = machine.sessions.at(-1);
  const lastRecord = history.at(-1);
  const isAnsweredInside =
    lastRecord !== undefined && !lastRecord.isOnHost && asksForRelease(lastRecord);
  return Object.values(machine.containers).filter(
    ({ id, logs }) =>
      logs.some(({ text }) => text.includes(HOST_KERNEL.release)) ||
      (isAnsweredInside && session?.kind === 'container' && session.containerId === id),
  );
}

function asksForRelease(record: CommandRecord): boolean {
  return hasRun(
    record,
    ([name, ...options]) =>
      name === 'uname' && options.some((option) => /^-[a-z]*[arv]/.test(option)),
  );
}

function isFromAlpine({ imageId }: Container, machine: Machine): boolean {
  return machine.images[imageId]?.tags.some((tag) => tag.startsWith('alpine:')) === true;
}
