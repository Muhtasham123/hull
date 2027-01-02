import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import { createShellContext } from '../commands/in-container/programs';
import { outputOf, planPackageSteps } from '../commands/in-container/package-manager';
import { childPath } from '../files/paths';
import { FileChanges } from '../commands/host/file-changes';
import type { MachineEvent } from '../types/events';
import type { FileEntry } from '../types/machine';
import { listExpressFiles } from './express-files';
import {
  NEW_VERSION_NOTICE,
  noLockLines,
  noPermissionLines,
  npmLogNote,
  outdatedLockLines,
} from './npm-messages';
import { readLockedDependencies } from './package-file';
import type { PackageFile } from './package-file';
import { directoryOf, planFailure, readSource } from './run-app';

/*
 * "npm ci" and "npm install". The simulator has no registry of packages, so it knows two
 * cases: no dependencies at all, and Express alone.
 */

interface InstallRequest {
  action: 'ci' | 'install';
  flags: readonly string[];
  typed: string;
  file: PackageFile;
  context: ProgramContext;
}

const DURATION_MS = { nothing: 1500, express: 3000 };
/**
 * What npm keeps in its cache, so that the layer is as large as the recorded one. "npm install"
 * keeps more than "npm ci" of the same packages.
 */
const CACHE_BYTES = {
  ci: { nothing: 2_717_000, express: 4_980_000 },
  install: { nothing: 2_717_000, express: 10_930_000 },
};
const LOCK_BYTES = 31_250;
const NO_PERMISSION_EXIT_CODE = 243;

export function planInstall(request: InstallRequest): ProgramPlan {
  const { action, flags, typed, file, context } = request;
  const skipsDevelopment = flags.includes('--omit=dev');
  if (flags.some((flag) => flag !== '--omit=dev')) {
    return { kind: 'unsupported', what: typed };
  }
  const wanted = { ...file.dependencies, ...(skipsDevelopment ? {} : file.devDependencies) };
  const names = Object.keys(wanted);
  const isExpress = names.length === 1 && names[0] === 'express';
  if (names.length > 0 && !isExpress) {
    return { kind: 'unsupported', what: `${typed} with the packages ${names.join(', ')}` };
  }
  const lockProblem = action === 'ci' ? findLockProblem(request) : null;
  return (
    lockProblem ??
    findPermissionProblem(request, isExpress) ??
    planFiles(request, isExpress ? 'express' : 'nothing', context)
  );
}

/** A user who is not root may install only into a folder that belongs to this user. */
function findPermissionProblem(
  { action, typed, context }: InstallRequest,
  isExpress: boolean,
): ProgramPlan | null {
  const shell = createShellContext(context);
  const directory = directoryOf(context);
  const modules = childPath(directory, 'node_modules');
  const lock = childPath(directory, 'package-lock.json');
  const files = new FileChanges(shell);
  const isNewFolder = files.find(modules) === null;
  if (action === 'install' && isExpress && isNewFolder && files.isForbidden(modules)) {
    const lines = [
      ...noPermissionLines(modules),
      ...NEW_VERSION_NOTICE,
      npmLogNote(context.nowMs, shell.homeDirectory),
    ];
    return planFailure(context, lines.join('\n'), NO_PERMISSION_EXIT_CODE);
  }
  // What npm says in these cases was not recorded.
  const isRefused =
    files.isForbidden(modules) ||
    files.isForbidden(childPath(modules, 'express')) ||
    files.isReadOnly(lock);
  return isRefused
    ? { kind: 'unsupported', what: `${typed} where ${shell.user} may not write` }
    : null;
}

function readLock(context: ProgramContext) {
  return readSource(context, childPath(directoryOf(context), 'package-lock.json'));
}

/** "npm ci" looks for the lock file first, so a missing package.json gives this error as well. */
export function findMissingLock(context: ProgramContext): ProgramPlan | null {
  return readLock(context).kind === 'missing' ? planMissingLock(context) : null;
}

function planMissingLock(context: ProgramContext): ProgramPlan {
  return planFailure(context, [...noLockLines(), npmLogNote(context.nowMs)].join('\n'), 1);
}

/** "npm ci" wants a package-lock.json that fits package.json. */
function findLockProblem({ file, context, typed }: InstallRequest): ProgramPlan | null {
  const lock = readLock(context);
  if (lock.kind === 'missing') {
    return planMissingLock(context);
  }
  // npm wrote the file itself, and the simulator kept only its size.
  if (lock.kind === 'unsupported') {
    return null;
  }
  const locked = readLockedDependencies(lock.source);
  const wanted = { ...file.dependencies, ...file.devDependencies };
  if (locked !== null && JSON.stringify(sorted(locked)) === JSON.stringify(sorted(wanted))) {
    return null;
  }
  const lacksExpress = locked !== null && Object.keys(locked).length === 0 && 'express' in wanted;
  return lacksExpress
    ? planFailure(
        context,
        [...outdatedLockLines(), ...NEW_VERSION_NOTICE, npmLogNote(context.nowMs)].join('\n'),
        1,
      )
    : { kind: 'unsupported', what: `${typed} with this package-lock.json` };
}

function sorted(texts: Record<string, string>): [string, string][] {
  return Object.entries(texts).sort(([first], [second]) => (first < second ? -1 : 1));
}

function planFiles(
  { action, file, typed }: InstallRequest,
  what: 'nothing' | 'express',
  context: ProgramContext,
): ProgramPlan {
  const seconds = Math.max(1, Math.round(DURATION_MS[what] / 1000) - 1);
  const lines =
    what === 'express'
      ? [
          '',
          `added 68 packages, and audited 69 packages in ${String(seconds)}s`,
          '',
          '31 packages are looking for funding',
          '  run `npm fund` for details',
          '',
          'found 0 vulnerabilities',
        ]
      : ['', `up to date, audited 1 package in ${String(seconds)}s`, '', 'found 0 vulnerabilities'];
  const output = outputOf(lines);
  if (what === 'express') {
    NEW_VERSION_NOTICE.forEach((line) => {
      output.error(line);
    });
  }
  return planPackageSteps(
    context,
    [
      {
        title: 'Install the packages',
        output,
        durationMs: DURATION_MS[what],
        fetches: typed,
        events: writtenFiles(action, file, what, context),
      },
    ],
    0,
  );
}

function writtenFiles(
  action: 'ci' | 'install',
  file: PackageFile,
  what: 'nothing' | 'express',
  context: ProgramContext,
): MachineEvent[] {
  const directory = directoryOf(context);
  const shell = createShellContext(context);
  const owner = { owner: shell.user, group: shell.user, modifiedAtMs: context.nowMs };
  const folder = (unknownBytes: number): FileEntry => ({
    kind: 'directory',
    mode: 'drwxr-xr-x',
    ...owner,
    unknownBytes,
  });
  const textFile = (content: string | null, sizeBytes: number): FileEntry => ({
    kind: 'file',
    mode: '-rw-r--r--',
    ...owner,
    content,
    sizeBytes,
  });
  const files: (readonly [string, FileEntry])[] = [
    [childPath(shell.homeDirectory, '.npm'), folder(CACHE_BYTES[action][what])],
  ];
  if (action === 'install') {
    const lock = what === 'nothing' ? lockTextOf(file) : null;
    files.push([
      childPath(directory, 'package-lock.json'),
      textFile(lock, lock?.length ?? LOCK_BYTES),
    ]);
  }
  if (what === 'express') {
    files.push(...listExpressFiles(childPath(directory, 'node_modules'), owner));
  }
  const containerId = context.container.id;
  return files.map(([path, entry]) => ({
    type: 'container.file-written',
    containerId,
    path,
    entry,
  }));
}

/** package-lock.json of an app without packages, as npm writes it. */
function lockTextOf({ name, version, lockEntry }: PackageFile): string {
  const lock = { name, version, lockfileVersion: 3, requires: true, packages: { '': lockEntry } };
  return `${JSON.stringify(lock, null, 2)}\n`;
}
