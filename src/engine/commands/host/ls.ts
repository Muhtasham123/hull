import {
  compareInCLocale,
  findEntry,
  knowsAllOf,
  linkCountOf,
  listNames,
  lookUp,
  type ExistingFileEntry,
  type FileView,
} from '../../files/file-view';
import { fileViewOf } from '../../files/file-target';
import { childPath, parentDirectory, resolvePath } from '../../files/paths';
import { hasAccess } from '../../files/permissions';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { readShortFlags } from '../short-flags';
import {
  formatBusyBoxColumns,
  formatBusyBoxLongListing,
  formatGnuColumns,
  formatGnuLongListing,
  totalBlocks,
  type ListedFile,
} from './ls-format';

interface ListingOptions {
  showsHidden: boolean;
  isLong: boolean;
  /** "-d": a folder is listed like a file, without what is in it. */
  listsFoldersThemselves: boolean;
  isRecursive: boolean;
}

interface Operand {
  /** As the student typed it, which is how ls prints it. */
  typed: string;
  path: string;
  entry: ExistingFileEntry;
}

export const lsCommand: ShellCommand = {
  name: 'ls',
  plan: (words, context) => {
    const { flags, operands, unknownOption } = readShortFlags(words, 'adlR');
    if (unknownOption !== null) {
      return planUnsupported(context.machine, `ls ${unknownOption}`);
    }
    const options: ListingOptions = {
      showsHidden: flags.has('a'),
      isLong: flags.has('l'),
      listsFoldersThemselves: flags.has('d'),
      isRecursive: flags.has('R'),
    };
    return planListing(operands.length === 0 ? ['.'] : operands, options, context);
  },
};

function planListing(
  typedOperands: readonly string[],
  options: ListingOptions,
  context: ShellCommandContext,
): CommandPlan {
  const view = fileViewOf(context.machine, context.files);
  const output = new ShellOutput();
  const files: Operand[] = [];
  const directories: Operand[] = [];
  let exitCode = 0;

  // ls shows its arguments in alphabetical order, not in the order they were typed.
  for (const typed of [...typedOperands].sort(compareInCLocale)) {
    const path = resolvePath(typed, context.currentDirectory, context.homeDirectory);
    const found = lookUp(view, path, followsLink(typed, options));
    if (found.kind === 'unknown') {
      return planUnsupported(context.machine, `ls ${typed}`);
    }
    if (found.kind === 'missing') {
      const missing = describeMissing(typed, context);
      output.error(missing.text);
      exitCode = missing.exitCode;
      continue;
    }
    const operand = { typed, path, entry: found.entry };
    if (found.entry.kind !== 'directory' || options.listsFoldersThemselves) {
      files.push(operand);
      continue;
    }
    if (isClosedTo(found.entry, context)) {
      const message = describeForbidden(typed, context);
      output.error(message.text);
      exitCode = message.exitCode;
      continue;
    }
    directories.push(operand);
  }

  const unknownDirectory = directories.find(
    (directory) =>
      !knowsAllOf(view, directory.path) || !hasAccess(directory.entry, context.user, 'read'),
  );
  if (unknownDirectory !== undefined) {
    return planUnsupported(context.machine, `ls ${unknownDirectory.typed}`);
  }

  printFiles(files, options, view, context, output);
  const showsHeadings = typedOperands.length > 1 || options.isRecursive;
  directories.forEach((directory, index) => {
    const isFirstBlock = index === 0 && files.length === 0;
    printDirectory(
      directory.typed,
      directory.path,
      { isFirstBlock, showsHeadings },
      options,
      view,
      context,
      output,
    );
  });

  return planShellResult(context.machine, { output, exitCode, title: 'List files' });
}

/** "ls -l link" and "ls -d link" are about the link itself, not about what it points to. */
function followsLink(typed: string, options: ListingOptions): boolean {
  return typed.endsWith('/') || (!options.isLong && !options.listsFoldersThemselves);
}

/** A folder of a container that its user may not list. */
function isClosedTo(entry: ExistingFileEntry, context: ShellCommandContext): boolean {
  return context.files.kind === 'container' && !hasAccess(entry, context.user, 'read');
}

function describeForbidden(typed: string, { tools }: ShellCommandContext) {
  return tools === 'busybox'
    ? { text: `ls: can't open '${typed}': Permission denied`, exitCode: 1 }
    : { text: `ls: cannot open directory '${typed}': Permission denied`, exitCode: 2 };
}

/** What each kind of ls says about a name that does not exist. */
function describeMissing(
  typed: string,
  { tools }: ShellCommandContext,
): { text: string; exitCode: number } {
  return tools === 'busybox'
    ? { text: `ls: ${typed}: No such file or directory`, exitCode: 1 }
    : { text: `ls: cannot access '${typed}': No such file or directory`, exitCode: 2 };
}

function printFiles(
  files: readonly Operand[],
  options: ListingOptions,
  view: FileView,
  context: ShellCommandContext,
  output: ShellOutput,
): void {
  const listed = files.map((file) => toListedFile(file.typed, file.path, file.entry, view));
  printNames(listed, options, context, output);
}

interface BlockPlace {
  isFirstBlock: boolean;
  showsHeadings: boolean;
}

function printDirectory(
  shownName: string,
  path: string,
  place: BlockPlace,
  options: ListingOptions,
  view: FileView,
  context: ShellCommandContext,
  output: ShellOutput,
): void {
  if (!place.isFirstBlock) {
    output.out('\n');
  }
  if (place.showsHeadings) {
    output.out(`${shownName}:\n`);
  }
  const listed = listDirectory(path, options, view);
  if (options.isLong) {
    output.out(`total ${totalBlocks(listed)}\n`);
  }
  printNames(listed, options, context, output);

  if (!options.isRecursive) {
    return;
  }
  for (const file of listed) {
    if (file.entry.kind !== 'directory' || file.name === '.' || file.name === '..') {
      continue;
    }
    const childPlace = { isFirstBlock: false, showsHeadings: true };
    printDirectory(
      childPath(shownName, file.name),
      childPath(path, file.name),
      childPlace,
      options,
      view,
      context,
      output,
    );
  }
}

function printNames(
  listed: readonly ListedFile[],
  options: ListingOptions,
  context: ShellCommandContext,
  output: ShellOutput,
): void {
  if (listed.length === 0) {
    return;
  }
  const lines = options.isLong
    ? longListingOf(listed, context)
    : namesAsLines(
        listed.map((file) => file.name),
        context,
      );
  output.out(`${lines.join('\n')}\n`);
}

function longListingOf(listed: readonly ListedFile[], context: ShellCommandContext): string[] {
  return context.tools === 'busybox'
    ? formatBusyBoxLongListing(listed, context.nowMs)
    : formatGnuLongListing(listed, context.nowMs);
}

function namesAsLines(names: readonly string[], context: ShellCommandContext): string[] {
  if (!context.isTerminal) {
    return [...names];
  }
  return context.tools === 'busybox'
    ? formatBusyBoxColumns(names, context.terminalColumns)
    : formatGnuColumns(names, context.terminalColumns);
}

function listDirectory(path: string, options: ListingOptions, view: FileView): ListedFile[] {
  const names = listNames(view, path).filter(
    (name) => options.showsHidden || !name.startsWith('.'),
  );
  const listed = names.flatMap((name) => {
    const entry = findEntry(view, childPath(path, name));
    return entry === null ? [] : [toListedFile(name, childPath(path, name), entry, view)];
  });
  if (!options.showsHidden) {
    return listed;
  }
  const self = findEntry(view, path);
  const parent = findEntry(view, parentDirectory(path));
  const dotEntries = [
    ...(self === null ? [] : [toListedFile('.', path, self, view)]),
    ...(parent === null ? [] : [toListedFile('..', parentDirectory(path), parent, view)]),
  ];
  return [...dotEntries, ...listed];
}

function toListedFile(
  name: string,
  path: string,
  entry: ExistingFileEntry,
  view: FileView,
): ListedFile {
  return { name, entry, linkCount: linkCountOf(view, path, entry) };
}
