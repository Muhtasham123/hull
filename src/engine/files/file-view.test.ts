import { createMachine } from '../state/create-machine';
import {
  createTestContainer,
  createTestImage,
  TEST_NOW_MS,
  TEST_SEED,
} from '../testing/machine-with';
import type { FileEntry, FileTree } from '../types/machine';
import {
  compareInCLocale,
  containerFileView,
  findEntry,
  hostFileView,
  knowsAllOf,
  linkCountOf,
  listNames,
  lookUp,
  resolveLinks,
  type FileView,
} from './file-view';

function file(content: string): FileEntry {
  return {
    kind: 'file',
    mode: '-rw-r--r--',
    owner: 'root',
    group: 'root',
    content,
    sizeBytes: content.length,
    modifiedAtMs: 0,
  };
}

const DIRECTORY: FileEntry = {
  kind: 'directory',
  mode: 'drwxr-xr-x',
  owner: 'root',
  group: 'root',
  modifiedAtMs: 0,
};
const DELETED: FileEntry = { kind: 'deleted' };

function viewOf(...layers: FileTree[]): FileView {
  return { layers, knownTrees: ['/'], listedDirectories: [], linkCounts: {} };
}

describe('findEntry', () => {
  it('lets a higher layer win', () => {
    const view = viewOf({ '/etc/hostname': file('old') }, { '/etc/hostname': file('new') });

    expect(findEntry(view, '/etc/hostname')).toMatchObject({ content: 'new' });
  });

  it('hides a deleted file and everything below a deleted directory', () => {
    const view = viewOf(
      { '/data': DIRECTORY, '/data/a': file('a'), '/etc/b': file('b') },
      { '/data': DELETED, '/etc/b': DELETED },
    );

    expect(findEntry(view, '/data')).toBeNull();
    expect(findEntry(view, '/data/a')).toBeNull();
    expect(findEntry(view, '/etc/b')).toBeNull();
  });

  it('finds a file written again after its directory was deleted', () => {
    const view = viewOf({ '/data/a': file('a') }, { '/data': DELETED }, { '/data/c': file('c') });

    expect(findEntry(view, '/data/c')).toMatchObject({ content: 'c' });
    expect(findEntry(view, '/data/a')).toBeNull();
  });

  it('implies the directories that hold a known file', () => {
    const view = viewOf({ '/usr/share/nginx/html/index.html': file('html') });

    expect(findEntry(view, '/usr/share')).toMatchObject({ kind: 'directory' });
    expect(findEntry(view, '/')).toMatchObject({ kind: 'directory' });
    expect(findEntry(view, '/nope')).toBeNull();
  });
});

describe('listNames', () => {
  it('lists direct children of every layer in C order, without deleted ones', () => {
    const view = viewOf(
      { '/etc/os-release': file(''), '/etc/hostname': file(''), '/etc/apk/world': file('') },
      { '/etc/Zebra': file(''), '/etc/hostname': DELETED },
    );

    expect(listNames(view, '/etc')).toEqual(['Zebra', 'apk', 'os-release']);
    expect(listNames(view, '/')).toEqual(['etc']);
  });

  it('sorts upper case before lower case, as the C locale does', () => {
    expect(['b', 'a', 'B', '.x', '_y'].sort(compareInCLocale)).toEqual(['.x', 'B', '_y', 'a', 'b']);
  });
});

describe('host and container views', () => {
  it("knows the home directory in full and the rest as Ubuntu 24.04's files were recorded", () => {
    const view = hostFileView(createMachine(TEST_SEED, TEST_NOW_MS));

    expect(knowsAllOf(view, '/home/student')).toBe(true);
    expect(knowsAllOf(view, '/home/student/notes')).toBe(true);
    expect(knowsAllOf(view, '/home')).toBe(true);
    expect(knowsAllOf(view, '/usr/share')).toBe(false);
    // Docker writes /etc/hostname and more into /etc, which the recording left out.
    expect(knowsAllOf(view, '/etc')).toBe(false);
    expect(listNames(view, '/home')).toEqual(['student', 'ubuntu']);
    expect(findEntry(view, '/etc/os-release')).toMatchObject({ kind: 'symlink' });
  });

  it('counts links as overlay did: 1 for a directory in the image and a layer above', () => {
    const view = hostFileView(createMachine(TEST_SEED, TEST_NOW_MS));
    const home = findEntry(view, '/home');
    const studentHome = findEntry(view, '/home/student');

    expect(home === null ? null : linkCountOf(view, '/home', home)).toBe(1);
    expect(studentHome === null ? null : linkCountOf(view, '/home/student', studentHome)).toBe(2);
  });

  it('knows a directory the container made itself', () => {
    const container = createTestContainer(createTestImage(), {
      writableLayer: { '/data': DIRECTORY, '/data/a': file('a') },
    });
    const view = containerFileView(container);

    expect(knowsAllOf(view, '/data')).toBe(true);
    expect(knowsAllOf(view, '/etc')).toBe(false);
    expect(listNames(view, '/data')).toEqual(['a']);
  });
});

describe('lookUp', () => {
  const view: FileView = {
    layers: [{ '/data': DIRECTORY, '/data/a': file('a'), '/etc/os-release': file('x') }],
    knownTrees: ['/data'],
    listedDirectories: [],
    linkCounts: {},
  };

  it('finds what is there', () => {
    expect(lookUp(view, '/data/a')).toEqual({ kind: 'found', entry: file('a') });
  });

  it('knows that nothing else is in a known directory, or below a missing one', () => {
    expect(lookUp(view, '/data/b')).toEqual({ kind: 'missing' });
    expect(lookUp(view, '/data/b/c')).toEqual({ kind: 'missing' });
    expect(lookUp(view, '/data/a/c')).toEqual({ kind: 'missing' });
  });

  it('does not claim a file is missing where it knows only part of the files', () => {
    expect(lookUp(view, '/etc/hostname')).toEqual({ kind: 'unknown' });
    expect(lookUp(view, '/usr/bin/env')).toEqual({ kind: 'unknown' });
  });
});

describe('symbolic links', () => {
  const link = (target: string): FileEntry => ({
    kind: 'symlink',
    owner: 'root',
    group: 'root',
    target,
    modifiedAtMs: 0,
  });
  const view = viewOf({
    '/bin': link('usr/bin'),
    '/usr/bin/env': file('program'),
    '/etc/os-release': link('../usr/lib/os-release'),
    '/usr/lib/os-release': file('NAME="Ubuntu"'),
    '/loop': link('/loop'),
  });

  it('follows links in every part of a path', () => {
    expect(lookUp(view, '/bin/env')).toEqual({ kind: 'found', entry: file('program') });
    expect(lookUp(view, '/etc/os-release')).toEqual({
      kind: 'found',
      entry: file('NAME="Ubuntu"'),
    });
  });

  it('can leave the last link as it is', () => {
    expect(lookUp(view, '/bin', false)).toMatchObject({
      kind: 'found',
      entry: { kind: 'symlink' },
    });
    expect(lookUp(view, '/bin')).toMatchObject({ kind: 'found', entry: { kind: 'directory' } });
  });

  it('gives up on a loop', () => {
    expect(resolveLinks(view, '/loop')).toBeNull();
    expect(lookUp(view, '/loop')).toEqual({ kind: 'missing' });
  });
});
