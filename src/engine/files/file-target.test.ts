import { applyEvents } from '../state/apply-event';
import { createMachine } from '../state/create-machine';
import { assertMachineIsValid } from '../testing/assert-machine-is-valid';
import {
  createTestContainer,
  createTestImage,
  machineWith,
  TEST_NOW_MS,
  TEST_SEED,
} from '../testing/machine-with';
import type { FileEntry } from '../types/machine';
import type { FileTarget } from '../types/command';
import { deleteFileEvents, fileViewOf, writeFileEvent } from './file-target';
import { findEntry } from './file-view';

const NOTE: FileEntry = {
  kind: 'file',
  mode: '-rw-rw-r--',
  owner: 'student',
  group: 'student',
  content: 'hi\n',
  sizeBytes: 3,
  modifiedAtMs: TEST_NOW_MS,
};
const FOLDER: FileEntry = {
  kind: 'directory',
  mode: 'drwxrwxr-x',
  owner: 'student',
  group: 'student',
  modifiedAtMs: TEST_NOW_MS,
};
const HOST: FileTarget = { kind: 'host' };

describe('host files', () => {
  it('writes a file and removes a directory with everything in it', () => {
    let machine = applyEvents(createMachine(TEST_SEED, TEST_NOW_MS), [
      writeFileEvent(HOST, '/home/student/notes', FOLDER),
      writeFileEvent(HOST, '/home/student/notes/b.txt', NOTE),
      writeFileEvent(HOST, '/home/student/notes2', FOLDER),
    ]);
    expect(findEntry(fileViewOf(machine, HOST), '/home/student/notes/b.txt')).toEqual(NOTE);

    machine = applyEvents(machine, deleteFileEvents(machine, HOST, '/home/student/notes'));

    const notesPaths = Object.keys(machine.hostFiles).filter((path) => path.includes('notes'));
    expect(notesPaths).toEqual(['/home/student/notes2']);
    assertMachineIsValid(machine);
  });
});

describe('container files', () => {
  it('removes a file the container wrote itself', () => {
    const image = createTestImage();
    const container = createTestContainer(image, {
      writableLayer: { '/data': FOLDER, '/data/a': NOTE },
    });
    const target: FileTarget = { kind: 'container', containerId: container.id };
    let machine = machineWith({ images: [image], containers: [container] });

    machine = applyEvents(machine, deleteFileEvents(machine, target, '/data'));

    expect(machine.containers[container.id]?.writableLayer).toEqual({});
    expect(findEntry(fileViewOf(machine, target), '/data')).toBeNull();
  });

  it('fails loudly for a container that does not exist', () => {
    const machine = createMachine(TEST_SEED, TEST_NOW_MS);
    const target: FileTarget = { kind: 'container', containerId: 'missing' };

    expect(() => fileViewOf(machine, target)).toThrow('No container missing');
    expect(() => deleteFileEvents(machine, target, '/x')).toThrow('No container missing');
  });
});
