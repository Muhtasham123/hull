import type { LabDefinition } from '../lab-types';
import { prepareMachine } from '../prepare-machine';

const LAB_ID = 'containers/logs';
const ANSWER_FILE = '/home/student/missing.txt';
const MISSING_NAME = 'prices.txt';
const MINUTE_MS = 60_000;
/** What ran on this computer before. Only the container "report" failed. */
const EARLIER_LINES = [
  'docker pull alpine',
  'docker run -d --name backup alpine sh -c "echo Backup started; echo Backup finished"',
  `docker run -d --name report alpine sh -c "echo Starting the report; echo Reading the prices; cat /data/${MISSING_NAME}"`,
  'docker run -d --name cleanup alpine sh -c "echo Cleaning; echo Nothing to clean"',
];

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Find out why a container failed',
  createStartingMachine: (nowMs) =>
    prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS }),
  tasks: [
    {
      id: 'write-name',
      instruction:
        'One of the stopped containers failed, because a file is missing. Write the name of that file into missing.txt in your home directory.',
      hints: [
        'docker ps -a shows the exit code of each container in brackets. Zero means that all went well.',
        'Read the log of the container whose code is not zero: docker logs, then its name.',
        'Write the name with echo and >, for example: echo name.txt > missing.txt',
      ],
      isDone: ({ machine }) => {
        const file = machine.hostFiles[ANSWER_FILE];
        return file?.kind === 'file' && isAnswer(file.content ?? '');
      },
    },
    {
      id: 'remove-failed',
      instruction: 'Remove the container that failed. Keep the other two.',
      hints: [
        'Its log goes with it, so read the log first.',
        'docker rm and the name of the container removes one that is stopped.',
        'Type docker rm report and press Enter.',
      ],
      isDone: ({ machine }) => {
        const names = Object.values(machine.containers).map(({ name }) => name);
        return !names.includes('report') && names.includes('backup') && names.includes('cleanup');
      },
    },
  ],
  solution: [
    'docker ps -a',
    'docker logs report',
    `echo ${MISSING_NAME} > missing.txt`,
    'docker rm report',
  ],
};

/** One line with the name, alone or with its path. The whole log is no answer. */
function isAnswer(content: string): boolean {
  return new RegExp(`^(/data/)?${MISSING_NAME.replace('.', '\\.')}$`).test(content.trim());
}
