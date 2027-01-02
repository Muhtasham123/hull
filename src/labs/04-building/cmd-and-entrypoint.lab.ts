import type { Container, Image, Machine } from '@/engine';
import { addFiles } from '../add-files';
import type { LabDefinition, LabProgress } from '../lab-types';
import { prepareMachine } from '../prepare-machine';

const LAB_ID = 'building/cmd-and-entrypoint';
const MINUTE_MS = 60_000;
const EARLIER_LINES = ['docker pull alpine', 'mkdir hello greet plain count'];
/** What "wc -l" prints: a number, and the name of the file unless it came through "<". */
const LINE_COUNT = /^\s*[1-9]\d*(\s+\D\S*)?$/;

const DOCKERFILES = {
  'hello/Dockerfile': ['FROM alpine', 'CMD ["echo", "Hello"]'],
  'greet/Dockerfile': ['FROM alpine', 'ENTRYPOINT ["echo", "Hello"]', 'CMD ["world"]'],
  'plain/Dockerfile': ['FROM alpine', 'ENTRYPOINT echo Hello', 'CMD ["world"]'],
  'count/Dockerfile': ['FROM alpine', 'CMD ["wc", "-l", "/etc/passwd"]'],
};

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'An image that behaves like a command',
  createStartingMachine: (nowMs) =>
    addFiles(
      prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS }),
      nowMs,
      DOCKERFILES,
    ),
  tasks: [
    {
      id: 'build-tool',
      instruction:
        'The Dockerfile in the folder count has only a CMD. Change it so that its program always runs, and words after the image name are added to it. Build it as the image count.',
      hints: [
        'The part that always runs belongs in ENTRYPOINT. The part that may change stays in CMD.',
        'Write both as lists of words in square brackets. The program is wc, and -l makes it count lines.',
        'The file needs these lines: FROM alpine, then ENTRYPOINT ["wc", "-l"], then CMD ["/etc/passwd"]. Save it, and type docker build -t count count.',
      ],
      isDone: ({ machine }) => Object.values(machine.images).some(isTool),
    },
    {
      id: 'run-default',
      instruction:
        'Run count without any words after its name. It counts the lines of /etc/passwd, and that file is only a default.',
      hints: [
        'The default has to be in CMD, and not in ENTRYPOINT. Otherwise nobody can replace it.',
        'With CMD ["/etc/passwd"] in the image, type docker run --rm count and press Enter.',
      ],
      isDone: (progress) => listToolRuns(progress).some(isDefaultCount),
    },
    {
      id: 'run-other-file',
      instruction:
        'Let count count the lines of another file in the image, /etc/group. Give it only the name of the file.',
      hints: [
        'Words after the image name replace CMD, and here CMD is the name of the file.',
        'If you have to type wc or -l as well, that word is missing in ENTRYPOINT.',
        'Type docker run --rm count /etc/group and press Enter.',
      ],
      isDone: (progress) => listToolRuns(progress).some(isCountOfOtherFile),
    },
    {
      id: 'run-other-program',
      instruction:
        'You want to see the lines of /etc/group, and not their number. Start another program, such as cat, from the same image count.',
      hints: [
        'A word after the image name does not help here, because it goes to wc.',
        'The option --entrypoint comes before the image name. The name of the file comes after it.',
        'Type docker run --rm --entrypoint cat count /etc/group and press Enter.',
      ],
      isDone: ({ machine }) => Object.values(machine.containers).some(runsOtherProgram(machine)),
    },
  ],
  solution: [
    `printf 'FROM alpine\\nENTRYPOINT ["wc", "-l"]\\nCMD ["/etc/passwd"]\\n' > count/Dockerfile`,
    'docker build -t count count',
    'docker run --rm count',
    'docker run --rm count /etc/group',
    'docker run --rm --entrypoint cat count /etc/group',
  ],
};

interface ToolRun {
  image: Image;
  /** The words after the ENTRYPOINT: those of the student, or else the CMD of the image. */
  words: readonly string[];
  output: readonly string[];
}

/** The image count, when words after its name reach its program. */
function isTool({ tags, config }: Image): boolean {
  return (
    tags.some((tag) => tag.startsWith('count:')) &&
    config.entrypoint.length > 0 &&
    !isShellForm(config.entrypoint)
  );
}

/** "ENTRYPOINT wc -l" becomes these three words, and the shell ignores all words after them. */
function isShellForm(entrypoint: readonly string[]): boolean {
  return entrypoint.length === 3 && entrypoint[0] === '/bin/sh' && entrypoint[1] === '-c';
}

/** Every container that runs the ENTRYPOINT of the image count itself. */
function listToolRuns({ machine }: LabProgress): ToolRun[] {
  return Object.values(machine.containers).flatMap((container) => {
    const image = findTool(machine, container);
    if (image === undefined || !isSame(container.entrypoint, image.config.entrypoint)) {
      return [];
    }
    return {
      image,
      words: container.command.slice(container.entrypoint.length),
      output: container.logs.map(({ text }) => text),
    };
  });
}

function findTool(machine: Machine, { imageId }: Container): Image | undefined {
  const image = machine.images[imageId];
  return image !== undefined && isTool(image) ? image : undefined;
}

function isDefaultCount({ image, words, output }: ToolRun): boolean {
  const { cmd } = image.config;
  return isSame(words, cmd) && cmd.some((word) => word.endsWith('passwd')) && isLineCount(output);
}

/** An option such as -l among the words means that the program does not know its own job. */
function isCountOfOtherFile({ image, words, output }: ToolRun): boolean {
  const isOnlyFile = words.length === 1 && words[0]?.startsWith('-') === false;
  return isOnlyFile && !isSame(words, image.config.cmd) && isLineCount(output);
}

function isLineCount(output: readonly string[]): boolean {
  return output.length > 0 && output.every((line) => LINE_COUNT.test(line));
}

function runsOtherProgram(machine: Machine): (container: Container) => boolean {
  return (container) => {
    const image = findTool(machine, container);
    const [program] = container.entrypoint;
    return (
      image !== undefined &&
      program !== undefined &&
      program !== image.config.entrypoint[0] &&
      container.startedAtMs !== null &&
      container.startError === ''
    );
  };
}

function isSame(words: readonly string[], others: readonly string[]): boolean {
  return words.length === others.length && words.every((word, index) => word === others[index]);
}
