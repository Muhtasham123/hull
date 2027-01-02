import { readFileSync } from 'node:fs';

/*
 * Reads the recorded Docker output in docs/real-output, so engine tests can compare
 * what the simulator prints with what real Docker printed. It lives outside src/engine
 * because it reads files from disk.
 */

export interface RecordedBlock {
  /** The command as typed, such as "docker ps -n abc". */
  command: string;
  /** The printed lines. A block that printed nothing has none. */
  lines: string[];
  exitCode: number;
}

const BLOCK = /^###? `(.*)`\n\n```text\n([\s\S]*?)\n\[exit (\d+)\]\n```$/gm;

export function readRecordedBlocks(fileName: string): RecordedBlock[] {
  const url = new URL(`../docs/real-output/${fileName}`, import.meta.url);
  const text = readFileSync(url, 'utf8');
  return [...text.matchAll(BLOCK)].map((match) => {
    const output = match[2] ?? '';
    return {
      command: match[1] ?? '',
      lines: output === '(no output)' ? [] : output.split('\n'),
      exitCode: Number(match[3]),
    };
  });
}

/** The first block recorded for a command. Throws when there is none, to catch typos. */
export function findRecordedBlock(fileName: string, command: string): RecordedBlock {
  const block = readRecordedBlocks(fileName).find((candidate) => candidate.command === command);
  if (block === undefined) {
    throw new Error(`No recording of "${command}" in docs/real-output/${fileName}.`);
  }
  return block;
}

/** One command typed in a recorded interactive bash session, with what it printed. */
export interface RecordedShellStep {
  command: string;
  /** Exactly what was printed, with its newlines. */
  output: string;
  exitCode: number;
}

/*
 * In docs/real-output/05-shells.md a bash prompt reads "student@hull:~$ ls". The terminal
 * printed an empty line after each typed line, and a PROMPT_COMMAND printed "[exit N]"
 * after each command. A line continued with "> " belongs to the command.
 */
const BASH_PROMPT = /^student@hull:[^$]*\$ (.*)$/;
const EXIT_MARK = /^(.*)\[exit (\d+)\]$/;

export function readBashSession(block: RecordedBlock): RecordedShellStep[] {
  const steps: RecordedShellStep[] = [];
  const lines = block.lines;
  let index = lines.findIndex((line) => BASH_PROMPT.test(line));
  while (index !== -1 && index < lines.length) {
    const typed = readTypedCommand(lines, index);
    const printed = readPrintedOutput(lines, typed.nextIndex);
    steps.push({ command: typed.command, output: printed.output, exitCode: printed.exitCode });
    index = printed.nextIndex;
  }
  return steps;
}

/** The typed command at a prompt, with the lines bash asked for after "> ". */
function readTypedCommand(lines: readonly string[], promptIndex: number) {
  const commandLines = [BASH_PROMPT.exec(lines[promptIndex] ?? '')?.[1] ?? ''];
  // Each typed line is followed by the empty line the terminal printed.
  let index = promptIndex + 2;
  while ((lines[index] ?? '').startsWith('> ')) {
    commandLines.push((lines[index] ?? '').slice(2));
    index += 2;
  }
  return { command: commandLines.join('\n'), nextIndex: index };
}

/** What a command printed, up to the "[exit N]" its PROMPT_COMMAND added. */
function readPrintedOutput(lines: readonly string[], firstIndex: number) {
  const output: string[] = [];
  let index = firstIndex;
  let exitMatch = EXIT_MARK.exec(lines[index] ?? '');
  while (exitMatch === null && index < lines.length) {
    output.push(`${lines[index] ?? ''}\n`);
    index += 1;
    exitMatch = EXIT_MARK.exec(lines[index] ?? '');
  }
  // Text before "[exit N]" on the same line was printed without a newline.
  output.push(exitMatch?.[1] ?? '');
  return {
    output: output.join(''),
    exitCode: Number(exitMatch?.[2] ?? Number.NaN),
    nextIndex: index + 1,
  };
}

/** Every recorded step of a command typed in the bash sessions of a file, in order. */
export function findBashSteps(fileName: string, command: string): RecordedShellStep[] {
  const steps = readRecordedBlocks(fileName)
    .filter((block) => block.lines.some((line) => BASH_PROMPT.test(line)))
    .flatMap(readBashSession)
    .filter((candidate) => candidate.command === command);
  if (steps.length === 0) {
    throw new Error(`No bash session step "${command}" in docs/real-output/${fileName}.`);
  }
  return steps;
}

/** The first recorded step of a command typed in one of the bash sessions of a file. */
export function findBashStep(fileName: string, command: string): RecordedShellStep {
  const [step] = findBashSteps(fileName, command);
  if (step === undefined) {
    throw new Error(`No bash session step "${command}" in docs/real-output/${fileName}.`);
  }
  return step;
}

const TAB_STOP_COLUMNS = 8;

/**
 * The text as a terminal draws it, with each tab moved on to the next stop every
 * 8 columns. The recordings hold what the terminal showed, while GNU ls really
 * writes tabs: `ls -C t | od -c` in 05-shells.md shows one.
 */
export function asTerminalShowsIt(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      let shown = '';
      for (const character of line) {
        if (character === '\t') {
          shown += ' '.repeat(TAB_STOP_COLUMNS - (shown.length % TAB_STOP_COLUMNS));
        } else {
          shown += character;
        }
      }
      return shown;
    })
    .join('\n');
}

/** A file that a recording used, from the list at the start of its document. */
export function readRecordedFile(fileName: string, path: string): string {
  const url = new URL(`../docs/real-output/${fileName}`, import.meta.url);
  const text = readFileSync(url, 'utf8');
  const start = text.indexOf(`\`${path}\`:\n\n\`\`\`text\n`);
  if (start === -1) {
    throw new Error(`No file ${path} in docs/real-output/${fileName}.`);
  }
  const content = text.slice(text.indexOf('text\n', start) + 'text\n'.length);
  return `${content.slice(0, content.indexOf('\n```\n'))}\n`;
}
