import { describe, expect, it } from 'vitest';
import { readRecordedFiles, withHostFiles } from '../../../../../tests/build-output';
import { readRecordedBlocks } from '../../../../../tests/real-output';
import { LineSession } from '../../../testing/line-session';
import type { LineRun } from '../../../testing/line-session';

/** A container of a built image follows its Dockerfile. Recorded in 26-built-images.md. */

const RECORDING = '26-built-images.md';
const FILES = [
  'entry/Cmdshell',
  'entry/Echo',
  'entry/Full',
  'entry/Nocmd',
  'entry/Ports',
  'entry/Shellform',
  'health/Bad',
  'health/Good',
  'health/Off',
  'hc/Default',
  'hc/Slow',
  'hc/Nope',
  'hc/Ready',
  'hc/Web',
  'hc/Noweb',
  'hc/server.js',
];

interface PlayedCommand {
  command: string;
  recorded: string[];
  exitCode: number;
  lines: string[];
  run: LineRun;
}

/**
 * The simulator needs less time than a real computer, so these waits put each command between
 * the same two checks as in the recording. In seconds: before the command, and at "sleep".
 */
const OTHER_WAITS = new Map([
  ['docker run -d --name hr hready; sleep 5', { before: 0, sleep: 4 }],
  ['docker exec hr touch /ready; sleep 3', { before: 2, sleep: 2 }],
  ['docker exec hr rm /ready; sleep 3', { before: 2, sleep: 3 }],
]);

/** "a; sleep 5; b" waits between its commands, so each part is a line of its own here. */
function play(session: LineSession, command: string): { lines: string[]; run: LineRun } {
  const lines: string[] = [];
  let run: LineRun | null = null;
  const otherWait = OTHER_WAITS.get(command.split('; ').slice(0, 2).join('; '));
  session.wait((otherWait?.before ?? 0) * 1000);
  for (const part of command.split('; ')) {
    const wait = /^sleep (\d+)$/.exec(part);
    if (wait !== null) {
      session.wait((otherWait?.sleep ?? Number(wait[1])) * 1000);
      continue;
    }
    run = session.run(part);
    lines.push(...run.lines);
  }
  if (run === null) {
    throw new Error(`Nothing to run in: ${command}`);
  }
  return { lines, run };
}

function playBlocks(folder: string, from: string, to: string, leftOut: RegExp): PlayedCommand[] {
  const session = new LineSession({ terminalColumns: 160 });
  session.machine = withHostFiles(session.machine, readRecordedFiles(RECORDING, FILES));
  for (const image of ['alpine', 'nginx:alpine', 'node:24-alpine']) {
    session.run(`docker pull ${image}`);
  }
  session.run(`cd ${folder}`);
  const blocks = readRecordedBlocks(RECORDING);
  const start = blocks.findIndex(({ command }) => command === from);
  const end = blocks.findIndex(({ command }) => command === to);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return blocks
    .slice(start, end)
    .map(({ command, lines, exitCode }) => ({
      command,
      recorded: lines,
      exitCode,
      ...play(session, command),
    }))
    .filter(({ command }) => !leftOut.test(command));
}

/** IDs and times differ in every run, and so does the order of the variables of a shell. */
function normalise(lines: readonly string[]): string[] {
  return lines
    .filter((line) => line !== '' && !line.includes('-> [::]'))
    .map((line) =>
      line
        .replace(/\b[0-9a-f]{64}\b/g, 'DIGEST')
        .replace(/\b[0-9a-f]{12}\b/g, 'ID')
        .replace(/"\d{4}-\d\d-\d\dT[^"]*"/g, 'TIME')
        .replace(/"Pid":\d+/, 'PID')
        // The simulated computer has no IPv6, so wget names the address that it tried.
        .replaceAll('remote host (127.0.0.1)', 'remote host')
        .replace(/, \[::\]:\d+->\d+\/\w+/g, '')
        // How many checks fit into the wait depends on how fast the computer is.
        .replace(/(\{"Start":TIME[^}]*\})(?:,\1)+/g, '$1')
        .replace(/"FailingStreak":[1-9]/, 'STREAK')
        .replace(/(?:\d+|Less than a|About an?) (?:seconds?|minutes?)(?: ago)?/g, 'AGO')
        .replace(/ {2,}/g, '  ')
        .trimEnd(),
    );
}

describe('ENTRYPOINT, CMD and the other settings', () => {
  const played = playBlocks(
    'entry',
    'docker build -q -t echo -f Echo .',
    'docker build -t health:good -f Good .',
    // Volumes come in phase 6, and the builds have tests of their own. The simulator does not
    // know what is in /etc/apk, and says so.
    /^docker (?:build -t|volume)|\/etc\/apk/,
  );

  it.each(played)('$command', ({ command, recorded, exitCode, lines, run }) => {
    const isListOfVariables = command === 'docker run --name fl full';
    const arrange = (text: string[]) => (isListOfVariables ? [...text].sort() : text);
    // The recording computer had another container.
    const expected = recorded.filter((line) => !line.includes('peaceful_roentgen'));
    expect(arrange(normalise(lines))).toEqual(arrange(normalise(expected)));
    expect(run.exitCode).toBe(exitCode);
  });
});

describe('HEALTHCHECK', () => {
  const first = playBlocks(
    'health',
    'docker build -t health:good -f Good .',
    'docker rm -f hb hn hg ent pp',
    /^docker build -t/,
  );
  const more = playBlocks(
    'hc',
    'docker build -q -t hdef -f Default .',
    'docker rm -f hd hs hx hr hw hnw hnc hcr',
    /\| head/,
  );

  it.each([...first, ...more])('$command', ({ recorded, exitCode, lines, run }) => {
    expect(normalise(lines)).toEqual(normalise(recorded));
    expect(run.exitCode).toBe(exitCode);
  });
});
