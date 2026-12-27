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

const BLOCK = /^## `(.*)`\n\n```text\n([\s\S]*?)\n\[exit (\d+)\]\n```$/gm;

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
