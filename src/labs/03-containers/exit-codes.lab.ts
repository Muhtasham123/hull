import type { LabDefinition, LabProgress } from '../lab-types';
import { prepareMachine } from '../prepare-machine';

const LAB_ID = 'containers/exit-codes';
const ANSWER_FILE = '/home/student/causes.txt';
const MINUTE_MS = 60_000;
/** Four containers, broken in four ways. */
const EARLIER_LINES = [
  'docker pull alpine',
  'docker run -d --name prices alpine sh -c "echo Reading the prices; cat /data/prices.txt"',
  'docker run -d --name hello alpine ehco Good morning',
  'docker run -d --name shop nginx:alpine',
  'docker exec shop sh -c "echo \'server { listn 80; }\' > /etc/nginx/conf.d/default.conf"',
  'docker restart shop',
  'docker run -d --name timer alpine sleep 3600',
  'docker kill timer',
];

/** What a student may write for each cause. The task names the first one of each. */
const MISSING_FILE = /\b(missing|lost|no( such)?) ?file\b|\bfile( is)? (missing|not found)\b/;
const MISTYPED_PROGRAM =
  /\b(mistyped|misspelled|misspelt|wrong|unknown|missing|no such) ?(program|command)\b|\btypo\b|\b(program|command)( is)? (mistyped|not found)\b/;
const BROKEN_CONFIGURATION =
  /\b(broken|bad|wrong|invalid) ?(nginx )?config(uration)?\b|\bconfig(uration)?( is)? (broken|wrong|invalid)\b/;
const ENDED_BY_FORCE = /\b(ended|stopped) ?by ?force\b|\b(force ?)?killed\b|\bkill\b/;

const ALL_CAUSES = [MISSING_FILE, MISTYPED_PROGRAM, BROKEN_CONFIGURATION, ENDED_BY_FORCE];

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Find out what broke four containers',
  createStartingMachine: (nowMs) =>
    prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS }),
  tasks: [
    {
      id: 'prices',
      instruction:
        'Four containers are broken, each in another way: missing file, mistyped program, broken configuration, or ended by force. Write the cause of each into causes.txt in your home directory, one line for each container. Begin with prices.',
      hints: [
        'docker ps -a shows the state and the exit code. Then read the log: docker logs prices.',
        'A line has the name of the container and the cause in the words of the task. >> adds a line to a file.',
        "Type echo 'prices: missing file' >> causes.txt and press Enter.",
      ],
      isDone: (progress) => isCause(progress, 'prices', MISSING_FILE),
    },
    {
      id: 'hello',
      instruction: 'Add a line with the cause for hello.',
      hints: [
        'This container was never started, so its log is empty. Go on to the third step: docker inspect.',
        "docker inspect --format '{{.State.Error}}' hello shows why Docker could not start it.",
        "Type echo 'hello: mistyped program' >> causes.txt and press Enter.",
      ],
      isDone: (progress) => isCause(progress, 'hello', MISTYPED_PROGRAM),
    },
    {
      id: 'shop',
      instruction: 'Add a line with the cause for shop.',
      hints: [
        'This web server worked before, so the beginning of its log is fine. Look at the end.',
        'docker logs --tail 3 shop shows a line with [emerg]. It names a file and a line in it.',
        "Type echo 'shop: broken configuration' >> causes.txt and press Enter.",
      ],
      isDone: (progress) => isCause(progress, 'shop', BROKEN_CONFIGURATION),
    },
    {
      id: 'timer',
      instruction: 'Add a line with the cause for timer.',
      hints: [
        'Its log is empty, but the exit code is one of the numbers in this lesson.',
        'docker ps -a shows 137. The program did not end by itself.',
        "Type echo 'timer: ended by force' >> causes.txt and press Enter.",
      ],
      isDone: (progress) => isCause(progress, 'timer', ENDED_BY_FORCE),
    },
  ],
  solution: [
    'docker ps -a',
    'docker logs prices',
    "echo 'prices: missing file' > causes.txt",
    "docker inspect --format '{{.State.Error}}' hello",
    "echo 'hello: mistyped program' >> causes.txt",
    'docker logs --tail 3 shop',
    "echo 'shop: broken configuration' >> causes.txt",
    'docker logs timer',
    "echo 'timer: ended by force' >> causes.txt",
  ],
};

/**
 * The newest line about a container counts, so a wrong one can be corrected with another.
 * Capital letters and the signs between the words do not matter.
 */
function isCause({ machine }: LabProgress, containerName: string, cause: RegExp): boolean {
  const file = machine.hostFiles[ANSWER_FILE];
  const content = file?.kind === 'file' ? (file.content ?? '') : '';
  const lines = content
    .toLowerCase()
    .split('\n')
    .map((line) => line.replace(/[^a-z]+/g, ' ').trim());
  const newest = lines.findLast((line) => line.startsWith(`${containerName} `));
  const written = newest?.slice(containerName.length + 1) ?? '';
  // A line that names every cause is a guess.
  return cause.test(written) && ALL_CAUSES.filter((each) => each.test(written)).length === 1;
}
