import { createId } from '../format/id';
import type { FileEntry } from '../types/machine';

/*
 * The keys of the build cache (08-simulator-spec.md, section 10). The key of a step is made
 * from the key of the step before it, so one changed step changes every key after it: that
 * is why Docker builds all later steps again.
 */

export interface CacheStep {
  /** The instruction with its variables filled in, such as "COPY package.json .". */
  text: string;
  /**
   * What else the result depends on: the copied files for COPY and ADD, and for RUN its
   * variables, user, folder and shell.
   */
  inputs: readonly string[];
}

/** A new version of a base image has another digest, so nothing built on it is found. */
export function createBaseKey(baseDigest: string): string {
  return createKey(['base', baseDigest]);
}

export function createStepKey(parentKey: string, { text, inputs }: CacheStep): string {
  return createKey(['step', parentKey, text, ...inputs]);
}

/** The files that the docker command sent, kept so that the next build sends only changes. */
export function createSourceKey(what: 'dockerfile' | 'dockerignore' | 'context', folder: string) {
  return createKey(['source', what, folder]);
}

/** One text for each file, from its path, permissions and contents. Its time does not count. */
export function describeFiles(
  files: readonly (readonly [path: string, entry: FileEntry | undefined])[],
): string[] {
  return files.flatMap(([path, entry]) =>
    entry === undefined ? [] : [JSON.stringify([path, ...describeEntry(entry)])],
  );
}

function describeEntry(entry: FileEntry): (string | number)[] {
  switch (entry.kind) {
    case 'file':
      return ['file', entry.mode, entry.content ?? entry.sizeBytes, ...(entry.prints ?? [])];
    case 'directory':
      return ['directory', entry.mode];
    case 'symlink':
      return ['symlink', entry.target];
    case 'deleted':
      return ['deleted'];
  }
}

/** JSON keeps the parts apart, so that ["a b"] and ["a", "b"] give different keys. */
function createKey(parts: readonly string[]): string {
  return createId('build-cache', 0, JSON.stringify(parts));
}
