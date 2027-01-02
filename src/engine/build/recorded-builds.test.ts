import { describe, expect, it } from 'vitest';
import {
  normaliseBuild,
  normalisePlainBuild,
  readRecordedFiles,
  withHostFiles,
} from '../../../tests/build-output';
import { findRecordedBlock, readRecordedBlocks } from '../../../tests/real-output';
import { LineSession } from '../testing/line-session';

/*
 * Every recorded Dockerfile mistake and warning, typed into the simulator. Each block prints
 * its Dockerfile first, so the file comes from the recording too.
 */

const ERRORS = '24-dockerfile-errors.md';
const COMMAND = /^cat (\S+); (docker build .*)$/;

/** Right Dockerfiles that the simulator does not build, which it says itself. */
const NOT_SIMULATED = new Set(['OnBuild', 'Maintainer']);

/** Another file with the same step was built before these, so they came from the cache. */
const HAS_CACHED_STEP = new Set([
  'FromScratch',
  'AsCasing',
  'Lower',
  'Undefined',
  'StageCase',
  'Relative',
]);

const cases = readRecordedBlocks(ERRORS).flatMap(({ command, lines }) => {
  const [, name = '', build = ''] = COMMAND.exec(command) ?? [];
  const start = lines.findIndex((line) => line.startsWith('[+] Building'));
  if (name === '' || start === -1) {
    return [];
  }
  const shown = lines
    .slice(0, start)
    .map((line) => `${line}\n`)
    .join('');
  // An empty file shows only the line that stands above every build.
  const dockerfile = shown === '\n' ? '' : shown;
  return [{ name, build, dockerfile, recorded: lines.slice(start) }];
});

function createSession(files: Record<string, string>): LineSession {
  const session = new LineSession({ terminalColumns: 160 });
  session.machine = withHostFiles(session.machine, files);
  const images = Object.values(files).flatMap((text) =>
    [
      ...text.matchAll(
        /^FROM (alpine|golang:1.27-alpine|node:24-alpine|node:24-slim|python:3.14-slim)\b/gim,
      ),
    ].map((match) => match[1]),
  );
  for (const image of new Set(images)) {
    session.run(`docker pull ${image ?? ''}`);
  }
  return session;
}

describe('the recorded Dockerfiles of 24-dockerfile-errors.md', () => {
  it.each(cases)('$name', ({ name, build, dockerfile, recorded }) => {
    const session = createSession({ [name]: dockerfile, 'a.txt': 'hi\n', 'b.txt': 'there\n' });
    if (HAS_CACHED_STEP.has(name)) {
      session.run(build);
    }
    const run = session.run(build);

    if (NOT_SIMULATED.has(name)) {
      expect(run.text).toContain('This simulator does not support');
      return;
    }
    expect(normaliseBuild(run.lines.slice(1))).toEqual(normaliseBuild(recorded));
  });
});

/** What is wrong before the build starts. */
const CLIENT_ERRORS = [
  ['docker build', ERRORS],
  ['docker build nowhere', ERRORS],
  ['docker build -t x nowhere', ERRORS],
  ['docker build .', ERRORS],
  ['docker build -t app .', ERRORS],
  ['docker build a.txt', ERRORS],
  ['docker build . .', ERRORS],
  ['docker build --nope .', ERRORS],
  ['docker build -t', ERRORS],
  ['docker build -t BAD -f FromScratch .', ERRORS],
  ['docker build -t a:b:c -f FromScratch .', ERRORS],
  ['docker build --build-arg -f FromScratch .', ERRORS],
  ['docker build -q nowhere', '29-more-builds.md'],
  ['docker build -f nodir/Dockerfile .', '29-more-builds.md'],
  ['docker build --progress=plain -f nodir/Dockerfile .', '29-more-builds.md'],
  ['docker build -t near -q -f Nothing .', '29-more-builds.md'],
  ['docker build --progress=bad .', '26-built-images.md'],
  ['docker builder nope', '26-built-images.md'],
  ['docker builder', '26-built-images.md'],
  ['docker buildx', '26-built-images.md'],
] as const;

describe('mistakes in the command itself', () => {
  it.each(CLIENT_ERRORS)('%s', (command, fileName) => {
    const recorded = findRecordedBlock(fileName, command);
    const session = createSession({ FromScratch: 'FROM scratch\nCOPY a.txt /\n', 'a.txt': 'hi\n' });
    const run = session.run(command);

    expect(normaliseBuild(run.lines)).toEqual(normaliseBuild(recorded.lines));
    expect(run.exitCode).toBe(recorded.exitCode);
  });

  it.each([
    'docker build --secret id=x .',
    'docker build --platform linux/arm64 .',
    'docker build --push .',
    'docker build https://github.com/docker/welcome-to-docker.git',
    'docker build -',
  ])('%s says that the simulator lacks it', (command) => {
    const session = createSession({ Dockerfile: 'FROM alpine\n' });
    const run = session.run(command);

    expect(run.text).toContain('This simulator does not support');
    expect(run.exitCode).not.toBe(0);
  });
});

const RUNS = '25-run-in-a-build.md';
const RUN_COMMAND = /^docker build (--progress=plain )?(?:-t \w+ )?-f (\w+) \.$/;
const RUN_FILES = ['a.txt', 'package.json'].map((name) => `runs/${name}`);

/*
 * Files that the simulator does not install or find in the same way: it says so in the build.
 * "Broken" needs the files of another folder.
 */
const LEFT_OUT = new Set(['Apknope', 'Apt', 'PipNope', 'Broken']);

const runCases = readRecordedBlocks(RUNS).flatMap(({ command, lines }) => {
  const [, plain, name = ''] = RUN_COMMAND.exec(command) ?? [];
  return name === '' || LEFT_OUT.has(name)
    ? []
    : [{ name, command, isPlain: plain !== undefined, recorded: lines }];
});

/** What was different only because of what was built before, or of the recording computer. */
function withoutChance(lines: readonly string[]): string[] {
  return (
    lines
      // Docker leaves the first line of apt-get out of the list of the last lines.
      .filter((line) => !/^TIME (?:npm notice|Reading package lists)/.test(line))
      .map((line) =>
        line
          .replace('CACHED [2/3] WORKDIR', '[2/3] WORKDIR')
          // The start of this one line is missing in the recording.
          .replace(/^line 0: foo/, 'TIME /bin/sh: line 0: foo')
          .replace(
            'TIME -rwxr-xr-x root     root            31',
            'TIME -rw-r--r-- root     root            31',
          ),
      )
  );
}

describe('the recorded RUN steps of 25-run-in-a-build.md', () => {
  it.each(runCases)('$command', ({ name, command, isPlain, recorded }) => {
    const files = readRecordedFiles(RUNS, [`runs/${name}`, ...RUN_FILES]);
    const session = createSession(files);
    session.run('cd runs');
    const run = session.run(command);
    const normalise = isPlain ? normalisePlainBuild : normaliseBuild;
    const start = recorded[0] === '' ? 0 : 1;

    const shown = run.lines.slice(isPlain ? 0 : start);
    expect(withoutChance(normalise(shown))).toEqual(withoutChance(normalise(recorded)));
  });
});
