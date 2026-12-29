import { findRecordedBlock, readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { applyEvents } from '../../../state/apply-event';
import { planElapsedTime } from '../../../plan/plan-elapsed-time';
import { LineSession } from '../../../testing/line-session';

const DISK = '12-disk-usage.md';
const FIRST = '01-images-containers-volumes-networks.md';
const IMAGES = '07-images.md';
const CONTAINERS = '08-containers.md';
const BUILD = '03-build-and-advanced.md';
const FLAGS = '06-help-and-flags.md';
/** File 12 was recorded on 28 December, when alpine, made on 16 December, was "12 days ago". */
const DISK_RECORDING_MS = Date.UTC(2026, 11, 28, 19, 50, 0);
const IMAGES_RECORDING_MS = Date.UTC(2026, 11, 27, 18, 0, 0);
const SMALL_IMAGES = ['hello-world', 'alpine', 'alpine:3.24', 'nginx:alpine', 'busybox'];
const EVERY_IMAGE = [
  'hello-world',
  'alpine',
  'nginx:alpine',
  'alpine:3.24',
  'nginx',
  'redis:alpine',
  'redis',
  'busybox',
  'ubuntu',
  'ubuntu:24.04',
  'postgres',
  'postgres:17-alpine',
];
/**
 * The containers file 12 made, oldest first. Four of them wrote a file with "sh -c",
 * which the simulator does not run yet, so the same files are copied in with "docker cp"
 * instead; the writable layers, and so the sizes, come out the same. Their COMMAND
 * therefore differs, and is left out where it shows.
 */
const SETUP = [
  'docker run --name c-true alpine true',
  "printf 'hi\\n' > f",
  'docker run --name c-file alpine true',
  'docker cp f c-file:/f',
  'mkdir -p a/b',
  "printf 'hello\\n' > a/b/c",
  'docker run --name c-dir alpine true',
  'docker cp a c-dir:/',
  `printf '${'x'.repeat(10_000)}' > big`,
  'docker run --name c-big alpine true',
  'docker cp big c-big:/big',
  'docker run --name c-rm alpine rm /etc/motd',
  "printf 'y\\n' > z.sh",
  'docker run --name c-etc alpine true',
  'docker cp z.sh c-etc:/etc/profile.d/z.sh',
  'docker create --name c-created busybox',
  'docker run -d --name web nginx:alpine',
];

function blocksOf(file: string, command: string): RecordedBlock[] {
  return readRecordedBlocks(file).filter((block) => block.command === command);
}

function nth(file: string, command: string, index: number): RecordedBlock {
  const block = blocksOf(file, command)[index];
  if (block === undefined) {
    throw new Error(`No recording ${String(index + 1)} of "${command}" in ${file}.`);
  }
  return block;
}

function pulled(names: readonly string[], nowMs: number): LineSession {
  const session = new LineSession({ nowMs });
  for (const name of names) {
    session.run(`docker pull ${name}`);
  }
  return session;
}

/** Lets planned exits happen, as the recording's pauses between commands did. */
function settle(session: LineSession, ms: number): void {
  session.nowMs += ms;
  session.machine = applyEvents(session.machine, planElapsedTime(session.machine, session.nowMs));
}

/** The simulator makes its own container IDs: simulated ID to the recorded one. */
type IdPairs = Map<string, string>;

/** Pairs the container with this name, while it still exists, with its recorded ID. */
function pairId(
  session: LineSession,
  pairs: IdPairs,
  name: string,
  recordedId: string | undefined,
): void {
  const container = Object.values(session.machine.containers).find((each) => each.name === name);
  if (container === undefined || recordedId === undefined) {
    throw new Error(`No container ${name} or no recorded ID for it.`);
  }
  pairs.set(container.id, recordedId);
}

function withRecordedIds(lines: readonly string[], pairs: IdPairs): string[] {
  return lines.map((line) => {
    let result = line;
    for (const [simulated, recorded] of pairs) {
      result = result
        .replaceAll(simulated, recorded)
        .replaceAll(simulated.slice(0, 12), recorded.slice(0, 12));
    }
    return result;
  });
}

function expectLine(session: LineSession, block: RecordedBlock, pairs: IdPairs = new Map()): void {
  const result = session.run(block.command);
  expect({
    command: block.command,
    lines: withRecordedIds(result.lines, pairs),
    exitCode: result.exitCode,
  }).toEqual({
    command: block.command,
    lines: block.lines,
    exitCode: block.exitCode,
  });
}

/**
 * CREATED and STATUS depend on the seconds between commands, and COMMAND on the setup,
 * so the container rows of "-v" are compared without them.
 */
function withoutTimes(lines: readonly string[]): string[][] {
  return lines.map((line) => {
    const cells = line.split(/\s{2,}/);
    return cells.length === 8
      ? [cells[0] ?? '', cells[1] ?? '', cells[3] ?? '', cells[4] ?? '', cells[7] ?? '']
      : cells;
  });
}

describe('docker system df and the prune commands, from a known start', () => {
  it('measures pulled images and prunes nothing, as file 12 starts', () => {
    const session = pulled(SMALL_IMAGES, DISK_RECORDING_MS);
    expectLine(session, nth(DISK, 'docker image prune -f', 0));
    expectLine(session, nth(DISK, 'docker system df', 0));
    expectLine(session, nth(DISK, 'docker system df -v', 0));
  });

  it('prunes one image without a name, freeing what no other image shares', () => {
    for (const name of ['hello-world', 'alpine:3.24', 'busybox']) {
      const session = pulled(SMALL_IMAGES, DISK_RECORDING_MS);
      const command = `docker tag ${name} old:1 && docker rmi ${name} && docker tag alpine old:1 && docker image prune -f`;
      expectLine(session, nth(DISK, command, 0));
    }
  });

  it('measures containers and prunes them, images and both together', () => {
    const session = pulled(SMALL_IMAGES, DISK_RECORDING_MS);
    for (const command of SETUP) {
      session.run(command);
      settle(session, 2000);
    }
    const ids: IdPairs = new Map();
    const pruneBlock = nth(DISK, 'docker container prune -f', 0);
    const recordedIds = pruneBlock.lines.slice(1, 8);
    ['c-created', 'c-etc', 'c-rm', 'c-big', 'c-dir', 'c-file', 'c-true'].forEach((name, index) => {
      pairId(session, ids, name, recordedIds[index]);
    });
    // Only the short ID of web was recorded, in "docker system df -v".
    pairId(session, ids, 'web', 'e2ab4a61f264');

    expectLine(session, nth(DISK, 'docker system df', 1), ids);
    const verbose = session.run('docker system df -v');
    expect(withoutTimes(withRecordedIds(verbose.lines, ids))).toEqual(
      withoutTimes(nth(DISK, 'docker system df -v', 1).lines),
    );
    expectLine(session, pruneBlock, ids);
    expectLine(session, nth(DISK, 'docker container prune -f', 1));
    expectLine(session, nth(DISK, 'docker system df', 2));

    session.run('docker run --name s1 alpine true');
    settle(session, 1000);
    const systemPrune = nth(DISK, 'docker system prune -f', 0);
    pairId(session, ids, 's1', systemPrune.lines[1]);
    expectLine(session, systemPrune, ids);

    session.run('docker run --name s2 alpine true');
    settle(session, 1000);
    expectLine(session, nth(DISK, 'docker image prune -a -f', 0));
    expectLine(session, nth(DISK, 'docker system df', 3));

    for (const name of ['hello-world', 'alpine:3.24', 'busybox']) {
      session.run(`docker pull ${name}`);
    }
    session.run('docker run --name s3 alpine true');
    settle(session, 1000);
    const allPrune = nth(DISK, 'docker system prune -a -f', 0);
    pairId(session, ids, 's3', allPrune.lines[1]);
    pairId(session, ids, 's2', allPrune.lines[2]);
    // Real Docker removed the images in another order; the simulator sorts them by name.
    const result = session.run(allPrune.command);
    const imageLines = (lines: readonly string[]) => lines.slice(5, -2);
    expect(withRecordedIds(result.lines, ids).slice(0, 5)).toEqual(allPrune.lines.slice(0, 5));
    expect(sortedRemovals(imageLines(result.lines))).toEqual(
      sortedRemovals(imageLines(allPrune.lines)),
    );
    expect(result.lines.slice(-2)).toEqual(allPrune.lines.slice(-2));

    expectLine(session, nth(DISK, 'docker system df', 4));
    expectLine(session, nth(DISK, 'docker system prune -f --volumes', 0));
    expectLine(session, nth(DISK, 'docker system prune -a -f --volumes', 0));
  });

  it('rejects the options those commands do not have', () => {
    const session = pulled([], DISK_RECORDING_MS);
    expectLine(session, nth(DISK, 'docker container prune -a', 0));
    expectLine(session, nth(DISK, 'docker system df -a', 0));
    for (const command of [
      'docker system df extra',
      'docker image prune extra',
      'docker container prune extra',
      'docker system prune extra',
    ]) {
      expectLine(session, findRecordedBlock(FLAGS, command));
    }
  });

  it('says that it cannot answer the question prune asks without -f', () => {
    const session = pulled([], DISK_RECORDING_MS);
    for (const command of [
      'docker image prune',
      'docker container prune',
      'docker system prune -a',
    ]) {
      const result = session.run(command);
      expect(result.exitCode).toBe(1);
      expect(result.lines[0]).toContain('does not support');
    }
  });
});

/** Groups the lines of each image, so two orders of the same images compare equal. */
function sortedRemovals(lines: readonly string[]): string[][] {
  const groups: string[][] = [];
  for (const line of lines) {
    if (line.startsWith('untagged:')) {
      groups.push([line]);
    } else {
      groups.at(-1)?.push(line);
    }
  }
  return groups.sort((first, second) => ((first[0] ?? '') < (second[0] ?? '') ? -1 : 1));
}

describe('docker system df and the prune commands, in the other files', () => {
  it('measures every catalogue image and prunes the one without a name, as in file 07', () => {
    const session = pulled(EVERY_IMAGE, IMAGES_RECORDING_MS);
    expectLine(session, findRecordedBlock(IMAGES, 'docker system df'));
    expectLine(session, findRecordedBlock(IMAGES, 'docker system df -v'));
    session.run('docker tag busybox old:1');
    session.run('docker rmi busybox');
    session.run('docker tag alpine old:1');
    expectLine(session, findRecordedBlock(IMAGES, 'docker image prune -f'));
  });

  it('prunes one stopped container, as in file 01', () => {
    const session = pulled(['alpine'], Date.UTC(2026, 11, 27, 16, 40, 0));
    session.run("docker run alpine sh -c 'exit 3'");
    settle(session, 1000);
    const block = findRecordedBlock(FIRST, 'docker container prune -f');
    const pairs: IdPairs = new Map();
    const [container] = Object.values(session.machine.containers);
    pairs.set(container?.id ?? '', block.lines[1] ?? '');
    expectLine(session, block, pairs);
  });

  it('prunes nothing when nothing is unused, as in files 03 and 08', () => {
    const session = pulled(['alpine'], DISK_RECORDING_MS);
    expectLine(session, findRecordedBlock(BUILD, 'docker image prune -f'));
    expectLine(session, nth(CONTAINERS, 'docker container prune -f', 1));
    expectLine(session, findRecordedBlock(CONTAINERS, 'docker system prune -f'));
  });
});
