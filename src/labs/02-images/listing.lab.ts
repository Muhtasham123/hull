import { createMachine } from '@/engine';
import type { LabDefinition } from '../lab-types';

const LAB_ID = 'images/listing';
const ANSWER_FILE = '/home/student/port.txt';

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Find the port of nginx',
  createStartingMachine: (nowMs) => createMachine(LAB_ID, nowMs),
  tasks: [
    {
      id: 'get-image',
      instruction: 'Get the image nginx:alpine, without making a container.',
      hints: [
        'docker run would make a container. Another command only gets the image.',
        'Type docker pull nginx:alpine and press Enter.',
      ],
      isDone: ({ machine }) =>
        Object.values(machine.images).some(({ tags }) => tags.includes('nginx:alpine')),
    },
    {
      id: 'write-port',
      instruction:
        'Find the port that nginx:alpine exposes, and write its number into the file port.txt in your home directory.',
      hints: [
        'docker inspect knows it. Look for ExposedPorts, as you did with redis:alpine.',
        'Type docker inspect nginx:alpine | grep tcp to see only the line with the port.',
        'Write the number with echo and >, for example: echo 1234 > port.txt',
      ],
      isDone: ({ machine }) => {
        const file = machine.hostFiles[ANSWER_FILE];
        return file?.kind === 'file' && isAnswer(file.content ?? '');
      },
    },
  ],
  solution: [
    'docker pull nginx:alpine',
    'docker inspect nginx:alpine | grep tcp',
    'echo 80 > port.txt',
  ],
};

/** One line with the port, such as "80" or "80/tcp". The whole answer of inspect is no answer. */
function isAnswer(content: string): boolean {
  const lines = content.trim().split('\n');
  return lines.length === 1 && /(?<!\d)80(?!\d)/.test(lines[0] ?? '');
}
