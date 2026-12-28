import { readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { DockerSession, wrapAt } from '../../../testing/docker-session';

const FIRST = '01-images-containers-volumes-networks.md';
const IMAGES = '07-images.md';
const COLUMNS = 160;

function recordings(fileName: string, command: string): RecordedBlock[] {
  return readRecordedBlocks(fileName).filter((block) => block.command === command);
}

function recording(fileName: string, command: string, index = 0): RecordedBlock {
  const block = recordings(fileName, command)[index];
  if (block === undefined) {
    throw new Error(`No recording ${String(index)} of ${command} in ${fileName}`);
  }
  return block;
}

function expectRecorded(session: DockerSession, block: RecordedBlock): void {
  const result = session.run(block.command);
  expect({ lines: wrapAt(result.lines, COLUMNS), exitCode: result.exitCode }).toEqual({
    lines: block.lines,
    exitCode: block.exitCode,
  });
}

/** Layers finish in a different order on each real pull, so they are compared as a set. */
function expectSamePull(session: DockerSession, block: RecordedBlock): void {
  const result = session.run(block.command);
  const isBlob = (text: string) => /^[0-9a-f]{12}: /.test(text);
  expect(result.exitCode).toBe(block.exitCode);
  expect(result.lines.filter((text) => !isBlob(text))).toEqual(
    block.lines.filter((text) => !isBlob(text)),
  );
  expect(result.lines.filter(isBlob).sort()).toEqual(block.lines.filter(isBlob).sort());
}

describe('docker pull', () => {
  it('pulls nginx:alpine as in the first recording', () => {
    expectRecorded(new DockerSession(), recording(FIRST, 'docker pull nginx:alpine'));
  });

  it('pulls every catalogue image as recorded', () => {
    const session = new DockerSession();
    const pulls = readRecordedBlocks(IMAGES)
      .slice(0, 13)
      .filter((block) => block.command.startsWith('docker pull'));
    for (const block of pulls) {
      expectSamePull(session, block);
    }
  });

  it('says the image is up to date the second time', () => {
    const session = new DockerSession();
    session.run('docker pull alpine');
    expectRecorded(session, recording(IMAGES, 'docker pull alpine', 1));
    expectRecorded(session, recording(IMAGES, 'docker pull library/alpine'));
    expectRecorded(session, recording(IMAGES, 'docker pull docker.io/library/alpine:latest'));
  });

  it('reuses a layer another image already has', () => {
    const session = new DockerSession();
    session.run('docker pull nginx:alpine');
    expectSamePull(session, recording(IMAGES, 'docker pull alpine:3.24', 1));
  });

  it.each([
    'docker pull nginx:nope',
    'docker pull doesnotexist123',
    'docker pull Alpine',
    'docker pull alpine@sha256:nope',
  ])('fails as recorded: %s', (command) => {
    expectRecorded(new DockerSession(), recording(IMAGES, command));
  });

  it('stores the image with its tag after the last step', () => {
    const session = new DockerSession();
    session.run('docker pull hello-world');
    const images = Object.values(session.machine.images);
    expect(images.map((image) => image.tags)).toEqual([['hello-world:latest']]);
  });

  it('says a pull from another registry is not supported yet', () => {
    const result = new DockerSession().run('docker pull localhost:5000/app');
    expect(result.exitCode).toBe(1);
    expect(result.stderr[0]).toContain('does not support');
  });
});
