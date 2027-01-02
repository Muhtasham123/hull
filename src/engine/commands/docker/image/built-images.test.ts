import { describe, expect, it } from 'vitest';
import { readRecordedFiles, withHostFiles } from '../../../../../tests/build-output';
import { readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { LineSession } from '../../../testing/line-session';

/** Images that were built, in every command that shows or removes images. */

const RECORDING = '26-built-images.md';

function createSession(): LineSession {
  const session = new LineSession({ terminalColumns: 160 });
  session.machine = withHostFiles(session.machine, readRecordedFiles(RECORDING, ['last/One']));
  session.run('docker pull alpine');
  session.run('cd last');
  return session;
}

/** IDs, times and sizes of single bytes differ in every build. */
function normalise(lines: readonly string[]): string[] {
  return lines
    .filter((line) => line !== '')
    .map((line) =>
      line
        .replace(/\b[0-9a-f]{64}\b/g, 'DIGEST')
        .replace(/\b[0-9a-f]{12}\b/g, 'ID')
        .replace(/"[a-z0-9]{25}"/, 'REF')
        .replace(/"\d{4}-\d\d-\d\dT[^"]*"/, 'TIME')
        .replace(/"(Size|size)": \d+/, '"$1": NUMBER')
        .replace(/\d+ (?:seconds?|minutes?|weeks) ago|About an? \w+ ago|Less than .* ago/g, 'AGO')
        .replace(/Up (?:\d+|Less than a) \w+/, 'UP')
        .replace(/ {2,}/g, '  ')
        .trimEnd(),
    );
}

/** The blocks of a recording from one command up to, and without, another. */
function blocksBetween(first: string, end: string | null, after = ''): RecordedBlock[] {
  const blocks = readRecordedBlocks(RECORDING);
  const offset = blocks.findIndex(({ command }) => command === after) + 1;
  const start = blocks.findIndex(({ command }, index) => index >= offset && command === first);
  const last = blocks.findIndex(({ command }, index) => index > start && command === end);
  expect(start).toBeGreaterThan(-1);
  return blocks.slice(start, last === -1 ? undefined : last);
}

/** The metadata block loses its closing brace too, so the recorded one is taken out whole. */
function withoutTagTime(lines: readonly string[]): string[] {
  const text = lines.join('\n');
  return text.replace(/ +"Metadata": \{[^}]*\},\n/, '').split('\n');
}

/** The part of the recording that run-built-images.test.ts plays. */
const FIRST_OF_HEALTH_CHECKS = 'docker build -q -t hdef -f Default .';

describe('images that lose their name', () => {
  const session = createSession();
  const blocks = blocksBetween('docker build -q -t one -t one:y -f One .', FIRST_OF_HEALTH_CHECKS);
  // Build cache in "system df" has tests of its own, and the container keeps its image here.
  const LEFT_OUT = /system df/;
  let hasForcedRemoval = false;
  const played = blocks.flatMap((block) => {
    if (LEFT_OUT.test(block.command)) {
      return [];
    }
    if (block.command.startsWith('docker rmi -f $(docker images -q --filter')) {
      hasForcedRemoval = true;
      return [];
    }
    if (hasForcedRemoval && block.command.startsWith('docker build')) {
      hasForcedRemoval = false;
      session.run('docker rm old');
      session.run('docker image prune -f');
    }
    return hasForcedRemoval ? [] : [{ ...block, run: session.run(block.command) }];
  });

  it.each(played)('$command', ({ lines, exitCode, run }) => {
    expect(normalise(run.lines)).toEqual(normalise(withoutTagTime(lines)));
    expect(run.exitCode).toBe(exitCode);
  });
});

describe('removing built images', () => {
  const session = createSession();
  const blocks = blocksBetween(
    'docker build -q -f One .',
    'docker image prune -a -f',
    "docker image inspect $(docker inspect keep --format '{{.Image}}') --format '{{.Id}}'",
  );
  const played = blocks
    // The recorded lists show many other images.
    .filter(({ command }) => !/^docker images (?:-a|--filter)/.test(command))
    .map((block) => ({ ...block, run: session.run(block.command) }));

  it.each(played)('$command', ({ lines, exitCode, run }) => {
    expect(normalise(run.lines)).toEqual(normalise(lines));
    expect(run.exitCode).toBe(exitCode);
  });

  it('prunes every name, and the digests after the last one', () => {
    const { lines } = session.run('docker image prune -a -f');

    expect(normalise(lines.filter((line) => /one:|untagged: alpine/.test(line)))).toEqual([
      'untagged: alpine:latest',
      'untagged: one:a',
      'untagged: one:b',
      'untagged: one:latest',
      'untagged: one:y',
    ]);
    const afterLast = lines.slice(lines.indexOf('untagged: one:b') + 1);
    expect(afterLast[0]).toMatch(/^deleted: sha256:/);
    expect(Object.keys(session.machine.images)).toEqual([]);
  });
});

describe('docker tag on a built image', () => {
  it('gives it a second name for the same layers', () => {
    const session = createSession();
    session.run('docker build -q -t one -f One .');
    session.run('docker tag one shop/one:1.0');

    expect(session.run('docker images -q').lines).toHaveLength(3);
    expect(session.run('docker run --rm shop/one:1.0 cat /one').lines).toEqual(['one']);
    expect(session.run('docker history shop/one:1.0').lines).toEqual(
      session.run('docker history one').lines,
    );
  });
});

describe('building again with the same tag', () => {
  it('leaves the old image without a name, also when a container uses it', () => {
    const session = createSession();
    session.run('docker build -q -t one -f One .');
    const oldId = session.run("docker image inspect one --format '{{.Id}}'").lines[0] ?? '';
    session.run('docker run -d --name keep one');
    session.run('echo "RUN echo two > /two" >> One');
    session.run('docker build -q -t one -f One .');

    expect(session.machine.images[oldId]?.tags).toEqual([]);
    expect(session.run("docker ps --format '{{.Image}}'").lines).toEqual([oldId.slice(7, 19)]);
    expect(session.run("docker ps --no-trunc --format '{{.Image}}'").lines).toEqual([oldId]);
    session.run('docker rm -f keep');
    expect(session.run('docker image prune -f').text).toContain(`deleted: ${oldId}`);
  });
});
