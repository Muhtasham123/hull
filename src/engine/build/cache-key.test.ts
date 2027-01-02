import { listContextPaths, readDockerignore } from '../dockerfile/dockerignore';
import type { FileTree } from '../types/machine';
import { createBaseKey, createStepKey, describeFiles } from './cache-key';
import type { CacheStep } from './cache-key';

const NODE = 'sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f';
const ALPINE = 'sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e';

function file(content: string, modifiedAtMs = 0): FileTree[string] {
  return {
    kind: 'file',
    mode: '-rw-r--r--',
    owner: 'student',
    group: 'student',
    content,
    sizeBytes: content.length,
    modifiedAtMs,
  };
}

const APP: FileTree = {
  '/app/package.json': file('{"name":"hello"}'),
  '/app/server.js': file('console.log(1)'),
  '/app/debug.log': file('old'),
  '/app/.dockerignore': file('*.log'),
};

/** What "COPY paths ." adds to a key: the files of the context that reach the build. */
function copy(text: string, files: FileTree, only?: string): CacheStep {
  const isIgnored = readDockerignore('*.log\n.dockerignore');
  const sent = listContextPaths(Object.keys(files), '/app', isIgnored).filter(
    (path) => only === undefined || path === only,
  );
  return { text, inputs: describeFiles(sent.map((path) => [path, files[`/app/${path}`]])) };
}

function steps(files: FileTree): CacheStep[] {
  return [
    { text: 'WORKDIR /app', inputs: [] },
    copy('COPY package.json .', files, 'package.json'),
    { text: 'RUN npm install', inputs: [] },
    copy('COPY . .', files),
    { text: 'RUN echo done', inputs: [] },
  ];
}

/** The key of every step, each made from the one before it. */
function keysOf(baseDigest: string, list: readonly CacheStep[]): string[] {
  const keys: string[] = [];
  let parentKey = createBaseKey(baseDigest);
  for (const step of list) {
    parentKey = createStepKey(parentKey, step);
    keys.push(parentKey);
  }
  return keys;
}

/** Which steps of a second build are found in the cache of the first. */
function cachedSteps(first: readonly string[], second: readonly string[]): boolean[] {
  return second.map((key) => first.includes(key));
}

describe('cache keys', () => {
  const before = keysOf(NODE, steps(APP));

  it('are the same when nothing changed', () => {
    expect(keysOf(NODE, steps(APP))).toEqual(before);
    expect(new Set(before).size).toBe(before.length);
  });

  it('change from the step that copies a changed file on', () => {
    const changed = { ...APP, '/app/server.js': file('console.log(2)') };
    const after = keysOf(NODE, steps(changed));

    expect(cachedSteps(before, after)).toEqual([true, true, true, false, false]);
  });

  it('change early when an early step copies the changed file', () => {
    const changed = { ...APP, '/app/package.json': file('{"name":"bye"}') };

    expect(cachedSteps(before, keysOf(NODE, steps(changed)))).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
  });

  it('change for a new file, a removed file and another name', () => {
    const added = { ...APP, '/app/new.js': file('') };
    const { '/app/server.js': server = file(''), ...removed } = APP;
    const renamed = { ...removed, '/app/index.js': server };

    for (const files of [added, removed, renamed]) {
      expect(cachedSteps(before, keysOf(NODE, steps(files)))[3]).toBe(false);
    }
  });

  it('change with the permissions of a file, but not with its time', () => {
    const touched = { ...APP, '/app/server.js': file('console.log(1)', 99_000) };
    const runnable = { ...file('console.log(1)'), mode: '-rwxr-xr-x' } as FileTree[string];

    expect(keysOf(NODE, steps(touched))).toEqual(before);
    expect(
      cachedSteps(before, keysOf(NODE, steps({ ...APP, '/app/server.js': runnable })))[3],
    ).toBe(false);
  });

  it('do not change with a file that .dockerignore leaves out', () => {
    const changed = { ...APP, '/app/debug.log': file('much more text') };

    expect(keysOf(NODE, steps(changed))).toEqual(before);
  });

  it('change from a changed instruction on', () => {
    const list = steps(APP);
    list[2] = { text: 'RUN npm ci', inputs: [] };

    expect(cachedSteps(before, keysOf(NODE, list))).toEqual([true, true, false, false, false]);
  });

  it('change when the order changes, although every instruction is the same', () => {
    const [workdir, packageJson, install, rest, last] = steps(APP);
    const reordered = [workdir, install, packageJson, rest, last].filter(
      (step) => step !== undefined,
    );

    expect(cachedSteps(before, keysOf(NODE, reordered))).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
  });

  it('change with a build argument from the first step that sees it', () => {
    const withArgument = (value: string): CacheStep[] => [
      { text: 'WORKDIR /app', inputs: [] },
      { text: 'RUN echo "$VERSION"', inputs: [`VERSION=${value}`] },
      { text: 'RUN echo done', inputs: [`VERSION=${value}`] },
    ];

    expect(cachedSteps(keysOf(NODE, withArgument('1')), keysOf(NODE, withArgument('2')))).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('all change with the base image', () => {
    expect(cachedSteps(before, keysOf(ALPINE, steps(APP)))).toEqual(before.map(() => false));
  });

  it('tell apart inputs that would read the same when joined', () => {
    const parentKey = createBaseKey(NODE);

    expect(createStepKey(parentKey, { text: 'RUN a', inputs: ['b c'] })).not.toBe(
      createStepKey(parentKey, { text: 'RUN a', inputs: ['b', 'c'] }),
    );
    expect(describeFiles([['a', file('b')]])).not.toEqual(describeFiles([['ab', file('')]]));
  });

  it('use the size of a file whose contents were not recorded', () => {
    const program = (sizeBytes: number): FileTree[string] => ({
      ...(file('') as Extract<FileTree[string], { kind: 'file' }>),
      content: null,
      sizeBytes,
    });

    expect(describeFiles([['tool', program(1)]])).not.toEqual(
      describeFiles([['tool', program(2)]]),
    );
  });
});
