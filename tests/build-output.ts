import { readRecordedFile } from './real-output';
import type { FileTree, Machine } from '../src/engine/types/machine';

/*
 * Compares a simulated build with a recorded one. The times, the digests and the order of the
 * steps that Docker does side by side are different in every real build, so they are taken
 * out of both.
 */

const HOME = '/home/student';
/** Any time before the tests start. */
const WRITTEN_AT_MS = Date.UTC(2026, 11, 1);

/** Puts files into the student's home folder, such as { 'app/Dockerfile': 'FROM alpine\n' }. */
export function withHostFiles(machine: Machine, files: Readonly<Record<string, string>>): Machine {
  const entries: FileTree = {};
  const owner = { owner: 'student', group: 'student', modifiedAtMs: WRITTEN_AT_MS };
  for (const [path, content] of Object.entries(files)) {
    const parts = path.split('/');
    for (let depth = 1; depth < parts.length; depth += 1) {
      const folder = `${HOME}/${parts.slice(0, depth).join('/')}`;
      entries[folder] = { kind: 'directory', mode: 'drwxr-xr-x', ...owner };
    }
    const sizeBytes = new TextEncoder().encode(content).length;
    entries[`${HOME}/${path}`] = { kind: 'file', mode: '-rw-r--r--', ...owner, content, sizeBytes };
  }
  return { ...machine, hostFiles: { ...machine.hostFiles, ...entries } };
}

/** Files that stand in a recording, by the same path. */
export function readRecordedFiles(
  fileName: string,
  paths: readonly string[],
): Record<string, string> {
  return Object.fromEntries(paths.map((path) => [path, readRecordedFile(fileName, path)]));
}

/** The lines of a build in a terminal, ready to compare. */
export function normaliseBuild(lines: readonly string[]): string[] {
  const plain = lines.map(normaliseLine);
  const start = plain.findIndex((line) => line.startsWith(' => '));
  if (start === -1) {
    return plain;
  }
  const length = plain.slice(start).findIndex((line) => !line.startsWith(' => '));
  const end = length === -1 ? plain.length : start + length;
  return [...plain.slice(0, start), ...sortSteps(plain.slice(start, end)), ...plain.slice(end)];
}

function normaliseLine(line: string): string {
  return (
    line
      .replace(/ +\d+\.\ds$/, '')
      .replace(/ +docker:default$/, '')
      .replace(/^(\[\+\] Building) \S+/, '$1')
      .replace(/sha256:[0-9a-f]{64}/g, 'sha256:…')
      .replace(/[a-z0-9]{25}::[a-z0-9]{25}/, 'REF')
      // The daemon is told when each file was changed, in as many bytes as that takes.
      .replace(/(transferring context:) (?!2B)\d\S*/, '$1 SIZE')
      .replace(/^\d+\.\d+(?= |$)/, 'TIME')
      .replace(/_logs\/\S+/, '_logs/…')
      .replace(/(audited \d+ packages? in) \d+m?s/, '$1 TIME')
      .replace(/^(TIME [-d][-rwx]{9}) +\d+ (.*) [A-Z][a-z]{2} +\d+ +[\d:]+ /, '$1 $2 DATE ')
      .replace(/^\[ +(\d+\/)/, '[$1')
      .trimEnd()
  );
}

/** Docker loads the context and the base images at the same time. */
function sortSteps(lines: readonly string[]): string[] {
  const steps: string[][] = [];
  for (const line of lines) {
    if (line.startsWith(' => => ')) {
      steps.at(-1)?.push(line);
    } else {
      steps.push([line.replace(/CACHED (?=(?:\[.*\] )?FROM )/, '')]);
    }
  }
  const isSideBySide = ([first = '']: string[]) => /load build context| FROM /.test(first);
  const sideBySide = steps.filter(isSideBySide).sort(([a = ''], [b = '']) => (a < b ? -1 : 1));
  const first = steps.findIndex(isSideBySide);
  const others = steps.filter((step) => !isSideBySide(step));
  return first === -1
    ? steps.flat()
    : [...others.slice(0, first), ...sideBySide, ...others.slice(first)].flat();
}

/** The lines of "--progress=plain", without numbers, times and lines that are said twice. */
export function normalisePlainBuild(lines: readonly string[]): string[] {
  const groups = new Map<string, string[]>();
  const others: string[] = [];
  for (const line of lines) {
    const [, number = '', text = ''] = /^#(\d+) ?(.*)$/.exec(line) ?? [];
    if (number === '') {
      others.push(line);
      continue;
    }
    // Docker went on with another step for a moment.
    if (text === '...') {
      continue;
    }
    const group = groups.get(number) ?? [];
    groups.set(number, group);
    group.push(normalisePlainLine(text));
  }
  const steps = [...groups.values()].map(tidyGroup);
  // Docker starts on steps before those above them are finished, so their order means nothing.
  const sorted = steps.sort(([a = ''], [b = '']) => (a < b ? -1 : 1));
  const below = others.filter((line) => line.trim() !== '').map(normaliseLine);
  return [...sorted.flat(), ...below];
}

function normalisePlainLine(text: string): string {
  const withoutTimes = text
    .replace(/(?: \d+\.\ds)? done$/, ' done')
    .replace(/^(?:DONE .*|CACHED)$/, 'DONE');
  return normaliseLine(withoutTimes);
}

/** "exporting layers" and "exporting layers done" are one line, as is a name said again. */
function tidyGroup(lines: readonly string[]): string[] {
  const isPartOfFile = (line: string) => /^transferring dockerfile: \d+B$/.test(line);
  const isFrom = / FROM |^FROM /.test(lines[0] ?? '');
  const kept = lines.filter((line, index) => {
    const isSaidAgain = lines.includes(`${line} done`) || lines.indexOf(line) < index;
    const isEmptyStart = /^transferring \w+:$/.test(line);
    return line.startsWith('TIME') || !(isSaidAgain || isEmptyStart || isPartOfFile(line));
  });
  const isEnd = (line: string) => line === 'DONE';
  kept.sort((first, second) => Number(isEnd(first)) - Number(isEnd(second)));
  return isFrom ? kept.filter((line) => line !== 'CACHED' && line !== 'DONE') : kept;
}
