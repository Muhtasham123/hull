import { findRecordedBlock, readRecordedBlocks } from '../../../../../tests/real-output';
import { DockerSession } from '../../../testing/docker-session';

const FIRST = '01-images-containers-volumes-networks.md';
const IMAGES = '07-images.md';
const FLAGS = '06-help-and-flags.md';
/** File 07 was recorded on this day: "alpine:latest", made on 16 December, is "11 days ago". */
const IMAGES_RECORDING_MS = Date.UTC(2026, 11, 27, 18, 0, 0);
/** The later "More of docker history" blocks were recorded a day after, when it was "12 days ago". */
const LATER_RECORDING_MS = Date.UTC(2026, 11, 28, 19, 43, 0);
const CATALOGUE_NAMES = [
  'hello-world',
  'alpine',
  'alpine:3.24',
  'nginx:alpine',
  'nginx',
  'redis:alpine',
  'redis',
  'busybox',
  'ubuntu',
  'ubuntu:24.04',
  'postgres',
  'postgres:17-alpine',
];

function sessionWithEveryImage(nowMs: number): DockerSession {
  const session = new DockerSession({ nowMs });
  for (const name of CATALOGUE_NAMES) {
    session.run(`docker pull ${name}`);
  }
  return session;
}

function expectRecorded(session: DockerSession, file: string, command: string): void {
  const result = session.run(command, { isTerminal: false });
  expect({ command, lines: result.lines, exitCode: result.exitCode }).toEqual({
    command,
    lines: findRecordedBlock(file, command).lines,
    exitCode: findRecordedBlock(file, command).exitCode,
  });
}

describe('docker history', () => {
  it('shows the steps of every catalogue image, as in file 07', () => {
    const session = sessionWithEveryImage(IMAGES_RECORDING_MS);
    for (const name of CATALOGUE_NAMES) {
      expectRecorded(session, IMAGES, `docker history ${name}`);
    }
  });

  it('follows --no-trunc, -q and -H=false, and names a missing image', () => {
    const session = sessionWithEveryImage(IMAGES_RECORDING_MS);
    expectRecorded(session, IMAGES, 'docker history --no-trunc alpine');
    expectRecorded(session, IMAGES, 'docker history -q nginx:alpine');
    expectRecorded(session, IMAGES, 'docker history -H=false alpine');
    expectRecorded(session, IMAGES, 'docker history nope');
  });

  it('prints every step in full with a template, as the recorded loop shows', () => {
    const session = sessionWithEveryImage(IMAGES_RECORDING_MS);
    const loop = readRecordedBlocks(IMAGES).find((block) =>
      block.command.includes('docker history --no-trunc --format'),
    );
    if (loop === undefined) {
      throw new Error('The recorded "docker history --format" loop is missing.');
    }
    const expected: string[] = [];
    const actual: string[] = [];
    for (const name of CATALOGUE_NAMES) {
      const result = session.run(
        `docker history --no-trunc --format '{{.CreatedAt}}|{{.Size}}|{{.CreatedBy}}|{{.Comment}}' ${name}`,
        { isTerminal: false },
      );
      actual.push(`=== ${name}`, ...result.lines);
    }
    expected.push(...loop.lines);
    expect(actual).toEqual(expected);
  });

  it('follows the formats recorded later', () => {
    const session = sessionWithEveryImage(LATER_RECORDING_MS);
    const later = readRecordedBlocks(IMAGES).filter(
      (block) =>
        block.command.startsWith('docker history') &&
        (block.command.includes('--format') || block.command.includes('-q --no-trunc')),
    );
    expect(later).toHaveLength(17);
    for (const block of later) {
      expectRecorded(session, IMAGES, block.command);
    }
  });

  it('matches file 01 and the argument error of file 06', () => {
    const session = new DockerSession({ nowMs: Date.UTC(2026, 11, 27, 16, 40, 0) });
    session.run('docker pull nginx:alpine');
    expectRecorded(session, FIRST, 'docker history nginx:alpine');
    expectRecorded(session, FLAGS, 'docker history');
  });

  it('says what it does not simulate', () => {
    const session = sessionWithEveryImage(IMAGES_RECORDING_MS);
    const result = session.run('docker history --platform linux/amd64 alpine');
    expect(result.exitCode).toBe(1);
    expect(result.lines[0]).toContain('does not support');
    const both = session.run("docker history -q --format '{{.ID}}' alpine");
    expect(both.lines[0]).toContain('does not support');
  });
});
