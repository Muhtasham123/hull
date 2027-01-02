import { describe, expect, it } from 'vitest';
import {
  normaliseBuild,
  normalisePlainBuild,
  readRecordedFiles,
  withHostFiles,
} from '../../../tests/build-output';
import { readRecordedBlocks } from '../../../tests/real-output';
import { listExpressFiles } from '../app-programs/express-files';
import { LineSession } from '../testing/line-session';

/* The recording for the last lessons of module 4, typed into the simulator. */

const RECORDING = '31-good-dockerfiles.md';
const FILES = [
  'unused/Dockerfile',
  'us/Dockerfile',
  'us/Owned',
  'us/package.json',
  'modules/Dockerfile',
  'modules/package.json',
  'modules/server.js',
  'modules/.env',
  'ignored/Dockerfile',
  'ignored/Several',
  'ignored/Add',
  'ignored/menu.txt',
  'ignored/.dockerignore',
];
const LOCK_BYTES = 31_250;
const OWNER = { owner: 'student', group: 'student', modifiedAtMs: Date.UTC(2026, 11, 1) };

/** The name of npm's log holds the time. */
function hideLogName(lines: readonly string[]): string[] {
  return lines.map((line) => line.replace(/_logs\/\S+-debug/, '_logs/NOW-debug'));
}

/** What the steps that made files say about their size, such as "4.85MB". */
function readSizes(lines: readonly string[]): string[] {
  return lines.flatMap((line) => /(?:npm install|COPY \. \.) # .* (\S+B) /.exec(line)?.[1] ?? []);
}

/**
 * Docker makes the folder while it looks for the file, and sometimes is done first. The
 * simulator finds the missing file before any step. It also does not count what Docker already
 * sent of the other files in the same line.
 */
function withoutRace(lines: readonly string[]): string[] {
  return lines
    .filter(
      (line) =>
        !/\] WORKDIR \/app$|^\[\+\] Building|^transferring context|^(?:CACHED|CANCELED|DONE)$/.test(
          line,
        ),
    )
    .map((line) => line.replace(/^ERROR: failed to compute cache key: /, 'ERROR: '));
}

const played = (() => {
  const session = new LineSession({ terminalColumns: 160 });
  session.machine = withHostFiles(session.machine, readRecordedFiles(RECORDING, FILES));
  const folder = '/home/student/modules';
  session.machine = {
    ...session.machine,
    hostFiles: {
      ...session.machine.hostFiles,
      ...Object.fromEntries(listExpressFiles(`${folder}/node_modules`, OWNER)),
      [`${folder}/package-lock.json`]: {
        kind: 'file',
        mode: '-rw-r--r--',
        ...OWNER,
        content: null,
        sizeBytes: LOCK_BYTES,
      },
    },
  };
  session.run('docker pull alpine');
  session.run('docker pull node:24-alpine');
  let moduleBuilds = 0;
  return readRecordedBlocks(RECORDING).map(({ command, lines, exitCode }) => {
    if (command.endsWith('-t modules modules')) {
      moduleBuilds += 1;
      if (moduleBuilds === 2) {
        session.run("printf 'node_modules\\n.env\\n' > modules/.dockerignore");
      }
    }
    return { command, recorded: lines, exitCode, run: session.run(command), moduleBuilds };
  });
})();

describe('the recording of good Dockerfiles', () => {
  it.each(played)('$command ($moduleBuilds)', ({ command, recorded, exitCode, run }) => {
    expect(run.exitCode).toBe(exitCode);
    if (command.startsWith('docker history')) {
      expect(readSizes(run.lines).length).toBe(2);
      return;
    }
    if (command.startsWith('docker run')) {
      expect(run.lines).toEqual(recorded);
      return;
    }
    const normalise = command.includes('plain') ? normalisePlainBuild : normaliseBuild;
    if (command.endsWith(' ignored')) {
      expect(withoutRace(normalise(run.lines))).toEqual(withoutRace(normalise(recorded)));
      return;
    }
    expect(hideLogName(normalise(run.lines))).toEqual(hideLogName(normalise(recorded)));
  });

  it('sends the packages once, and nothing of them with a .dockerignore', () => {
    const sent = played
      .filter(({ command }) => command.endsWith('-t modules modules'))
      .map(({ run }) => /load build context\n.*?context: (\S+)/.exec(run.text)?.[1]);
    expect(sent[0]).toBe('2.56MB');
    expect(sent[1]).toMatch(/^\d+B$/);
  });

  it('makes layers of about the recorded size', () => {
    const [before, after] = played
      .filter(({ command }) => command.startsWith('docker history'))
      .map(({ run }) => readSizes(run.lines));
    expect(before).toEqual(['4.85MB', '15.8MB']);
    expect(after?.[0]).toMatch(/kB$/);
  });
});
