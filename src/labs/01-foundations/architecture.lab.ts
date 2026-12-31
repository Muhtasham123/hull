import { createMachine } from '@/engine';
import type { LabDefinition } from '../lab-types';
import { hasRun } from '../read-history';

const LAB_ID = 'foundations/architecture';

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Three parts at work',
  createStartingMachine: (nowMs) => createMachine(LAB_ID, nowMs),
  tasks: [
    {
      id: 'both-versions',
      instruction: 'Find out which version the client has, and which version the daemon has.',
      hints: [
        'One command shows both. It is in the part "See it".',
        'The first part of the answer is about the client. The second is about the server.',
        'Type docker version and press Enter.',
      ],
      // The answer is only printed. Nothing in the machine changes.
      isDone: ({ history }) =>
        history.some((record) => record.isOnHost && hasRun(record, showsBothVersions)),
    },
    {
      id: 'fetched-image',
      instruction: 'Let the daemon fetch the image redis from the registry.',
      hints: [
        'You do not need a container for this. Fetching an image is called pulling it.',
        'The command is docker pull, followed by the name of the image.',
        'Type docker pull redis and press Enter.',
      ],
      isDone: ({ machine }) =>
        Object.values(machine.images).some(({ tags }) =>
          tags.some((tag) => tag.startsWith('redis:')),
        ),
    },
  ],
  solution: ['docker version', 'docker pull redis'],
};

/** "docker --version" does not count: the client answers that one without the daemon. */
function showsBothVersions(words: readonly string[]): boolean {
  return ['docker version', 'docker info', 'docker system info'].includes(words.join(' '));
}
