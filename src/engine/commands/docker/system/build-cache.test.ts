import { describe, expect, it } from 'vitest';
import { readRecordedFiles, withHostFiles } from '../../../../../tests/build-output';
import { readRecordedBlocks } from '../../../../../tests/real-output';
import { assertMachineIsValid } from '../../../testing/assert-machine-is-valid';
import { LineSession } from '../../../testing/line-session';

/** The build cache in "system df" and the prune commands. Recorded in 26-built-images.md. */

const RECORDING = '26-built-images.md';

function createSession(): LineSession {
  const session = new LineSession({ terminalColumns: 160 });
  session.machine = withHostFiles(session.machine, readRecordedFiles(RECORDING, ['last/One']));
  session.run('cd last');
  return session;
}

/** Times and IDs differ in every run. */
function normalise(lines: readonly string[]): string[] {
  return lines.map((line) =>
    line
      .replace(/\b[0-9a-f]{64}\b/g, 'DIGEST')
      .replace(/\b[0-9a-f]{12}\b/g, 'ID')
      .replace(/^[a-z0-9]{25}\b/, 'CACHE-ID')
      .replace(/^[a-z0-9]{12}\b/, 'CACHE')
      .replace(/(?:\d+|Less than a|About an?) (?:second|minute)s? ago/g, 'AGO')
      // The compressed copy of a small layer is not exact to the byte.
      .replace(/(\d+)\.\d+kB/g, '$1kB')
      .replace(/3\.89[89]MB/g, '3.9MB')
      .replace(/ {2,}/g, '  ')
      .trimEnd(),
  );
}

/** Real Docker removes the entries in an order of its own, and only the first row has two tabs. */
function inAnyOrder(lines: readonly string[]): string[] {
  return normalise(lines)
    .map((line) => line.replace('true \t\t', 'true \t').replace(/^(WARNING.*\[y\/N\] )ID/, '$1ID'))
    .sort();
}

describe('the build cache', () => {
  const session = createSession();
  const blocks = readRecordedBlocks(RECORDING);
  const start = blocks.findIndex(
    ({ command }, index) =>
      index > 200 &&
      command === 'docker system df' &&
      blocks[index + 1]?.command === 'docker pull -q alpine',
  );
  // The next part of the document is about "docker commit".
  const end = blocks.findIndex(({ command }) => command.includes('rm /etc/motd'));
  const played = blocks.slice(start, end).map((block) => {
    // "pull -q" is not simulated, and prints only the name.
    const isPull = block.command.startsWith('docker pull');
    const run = session.run(isPull ? 'docker pull alpine' : block.command);
    assertMachineIsValid(session.machine);
    session.wait(2000);
    return { ...block, run };
  });

  it('plays the whole recording', () => {
    expect(played.length).toBeGreaterThan(30);
  });

  const compared = played.filter(({ command }) => !command.startsWith('docker pull'));

  it.each(compared)('$command', ({ lines, exitCode, run }) => {
    expect(inAnyOrder(run.lines)).toEqual(inAnyOrder(lines));
    expect(run.exitCode).toBe(exitCode);
  });
});
