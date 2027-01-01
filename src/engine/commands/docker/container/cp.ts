import { containerFileView, findEntry, hostFileView, knowsAllOf } from '../../../files/file-view';
import type { FileView } from '../../../files/file-view';
import { baseName, childPath, parentDirectory, resolvePath } from '../../../files/paths';
import { formatDecimalSize } from '../../../format/size';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { lookUpContainer } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container, FileEntry, Machine } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { FileChanges, type FileChangesContext } from '../../host/file-changes';
import { planUnsupported } from '../errors';
import {
  collectTree,
  fitsTarHeaders,
  measureArchive,
  measureContent,
  type CopiedEntry,
} from './cp-tree';
import { noSuchContainer } from './each-container';

/*
 * "docker cp": copies a file or a folder between the host and a container, in either
 * direction, whether the container runs or not. Messages and sizes from
 * docs/real-output/11-container-tools.md and 04-registry-and-errors.md. The
 * "Successfully copied" line goes to stderr, and only when stdout is a terminal.
 *
 * Files keep their mode and time. They belong to root in a container and to the
 * student on the host, as the Docker reference for "docker cp" says.
 */

export const cpCommand: CommandDefinition = {
  path: ['docker', 'container', 'cp'],
  aliases: [['docker', 'cp']],
  completes: 'containers',
  summary: 'Copy files/folders between a container and the local filesystem',
  usage:
    'docker container cp [OPTIONS] CONTAINER:SRC_PATH DEST_PATH|-\n\tdocker cp [OPTIONS] SRC_PATH|- CONTAINER:DEST_PATH',
  options: [
    {
      name: 'quiet',
      shortName: 'q',
      kind: 'flag',
      description:
        'Suppress progress output during copy. Progress output is automatically suppressed if no terminal is attached',
    },
  ],
  minArguments: 2,
  maxArguments: 2,
  plan: planCp,
};

type CopyEnd =
  | { kind: 'host'; typed: string }
  | { kind: 'container'; typed: string; container: string; path: string }
  | { kind: 'stream' };

/** One side of the copy, read or written. */
interface Side {
  view: FileView;
  /** The absolute path the copy reads or writes. */
  path: string;
  /** The text the student typed for this side, such as "web:/tmp/". */
  typed: string;
  /** The path as typed, without the container's name. */
  typedPath: string;
  changesContext: FileChangesContext;
  /** Who owns what is written here. */
  owner: string;
}

type Outcome = { kind: 'error'; message: string } | { kind: 'unsupported'; what: string };

function planCp(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const [sourceText = '', destinationText = ''] = parsed.arguments;
  const typedLine = `docker cp ${sourceText} ${destinationText}`;
  const source = splitCopyArgument(sourceText);
  const destination = splitCopyArgument(destinationText);
  const containerEnd = findContainerEnd(source, destination, typedLine);
  if (containerEnd.kind !== 'container') {
    return planOutcome(context.machine, containerEnd);
  }
  const found = findCopyContainer(context.machine, containerEnd.container);
  if (found.kind !== 'found') {
    return planOutcome(context.machine, found);
  }
  const host = hostSide(context, source.kind === 'host' ? source.typed : destinationText);
  const inside = containerSide(context, found.container, containerEnd);
  const isIntoContainer = destination.kind === 'container';
  return planCopy(context, {
    from: isIntoContainer ? host : inside,
    to: isIntoContainer ? inside : host,
    container: found.container,
    typedContainer: containerEnd.container,
    isIntoContainer,
    isQuiet: parsed.options['quiet'] === true,
    typedLine,
  });
}

function planOutcome(machine: Machine, outcome: Outcome): CommandPlan {
  return outcome.kind === 'error'
    ? new PlanBuilder(machine).fail(outcome.message, 1)
    : planUnsupported(machine, outcome.what);
}

/** Exactly one side must be in a container. */
function findContainerEnd(
  source: CopyEnd,
  destination: CopyEnd,
  typedLine: string,
): Extract<CopyEnd, { kind: 'container' }> | Outcome {
  if (source.kind === 'stream' || destination.kind === 'stream') {
    return { kind: 'unsupported', what: `${typedLine}: a tar archive on stdin or stdout` };
  }
  if (source.kind === 'container' && destination.kind === 'container') {
    return { kind: 'unsupported', what: `${typedLine}: a copy between two containers` };
  }
  if (source.kind === 'container') {
    return source;
  }
  if (destination.kind === 'container') {
    return destination;
  }
  return { kind: 'error', message: 'must specify at least one container source' };
}

function findCopyContainer(
  machine: Machine,
  typed: string,
): { kind: 'found'; container: Container } | Outcome {
  const found = lookUpContainer(machine, typed);
  if (found.kind === 'ambiguous') {
    return { kind: 'unsupported', what: `a container ID prefix that fits more than one: ${typed}` };
  }
  if (found.kind === 'missing') {
    return { kind: 'error', message: noSuchContainer(typed) };
  }
  const container = found.value;
  // A paused container's files were not tried; restarting and dead ones are not simulated.
  if (!['created', 'running', 'exited'].includes(container.status)) {
    return { kind: 'unsupported', what: `docker cp with a container that is ${container.status}` };
  }
  return { kind: 'found', container };
}

/**
 * Docker's rule: an absolute path, or one whose part before ":" starts with ".", is on
 * the host; "-" is a tar stream; otherwise the part before ":" names a container.
 */
function splitCopyArgument(text: string): CopyEnd {
  if (text === '-') {
    return { kind: 'stream' };
  }
  const colon = text.indexOf(':');
  if (text.startsWith('/') || colon === -1 || text.slice(0, colon).startsWith('.')) {
    return { kind: 'host', typed: text };
  }
  return {
    kind: 'container',
    typed: text,
    container: text.slice(0, colon),
    path: text.slice(colon + 1),
  };
}

function hostSide(context: CommandContext, typed: string): Side {
  const session = context.machine.sessions[0];
  const homeDirectory = session.env['HOME'] ?? '/';
  const path = resolvePath(typed, session.currentDirectory, homeDirectory);
  return {
    view: hostFileView(context.machine),
    path,
    typed,
    typedPath: typed,
    owner: session.user,
    changesContext: {
      machine: context.machine,
      files: { kind: 'host' },
      currentDirectory: session.currentDirectory,
      homeDirectory,
      user: session.user,
      nowMs: context.nowMs,
    },
  };
}

/** Paths in a container are taken from its root folder. */
function containerSide(
  context: CommandContext,
  container: Container,
  end: { typed: string; path: string },
): Side {
  return {
    view: containerFileView(container),
    path: resolvePath(end.path, '/', '/root'),
    typed: end.typed,
    typedPath: end.path,
    owner: 'root',
    changesContext: {
      machine: context.machine,
      files: { kind: 'container', containerId: container.id },
      currentDirectory: '/',
      homeDirectory: '/root',
      user: 'root',
      nowMs: context.nowMs,
    },
  };
}

interface CopyRequest {
  from: Side;
  to: Side;
  container: Container;
  /** The container as the student named it. */
  typedContainer: string;
  isIntoContainer: boolean;
  isQuiet: boolean;
  typedLine: string;
}

function planCopy(context: CommandContext, request: CopyRequest): CommandPlan {
  const { to, container, isIntoContainer } = request;
  const read = readSource(request);
  if (read.kind !== 'read') {
    return planOutcome(context.machine, read);
  }
  const placement = placeCopy(read.entries, request);
  if (placement.kind !== 'placed') {
    return planOutcome(context.machine, placement);
  }
  const changes = new FileChanges(to.changesContext);
  if (!changes.canChange(placement.target)) {
    return planUnsupported(context.machine, request.typedLine);
  }
  writeTree(changes, placement.target, read.entries, to.owner);
  const builder = new PlanBuilder(context.machine);
  builder.addStep({
    title: isIntoContainer ? 'Copy into the container' : 'Copy out of the container',
    narration: isIntoContainer
      ? `The files are packed as a tar archive and unpacked into ${container.name}'s writable layer.`
      : `The daemon packs the files of ${container.name} as a tar archive, and the client unpacks it here.`,
    events: [
      {
        type: 'trace.api-request',
        method: isIntoContainer ? 'PUT' : 'GET',
        path: `/containers/${container.name}/archive`,
      },
      ...changes.events,
    ],
    output:
      request.isQuiet || !context.isTerminal
        ? []
        : [createLine(describeCopy(request, read.entries), 'normal', 'stderr')],
    durationMs: 300,
  });
  return builder.succeed();
}

function readSource(request: CopyRequest): { kind: 'read'; entries: CopiedEntry[] } | Outcome {
  const { from } = request;
  const tree = collectTree(from.view, from.path);
  if (tree.kind === 'unknown') {
    return {
      kind: 'unsupported',
      what: `${request.typedLine}: a folder the simulator does not fully know`,
    };
  }
  if (tree.kind === 'missing') {
    return describeMissingSource(request, from);
  }
  if (!fitsTarHeaders(baseName(from.path), tree.entries)) {
    return { kind: 'unsupported', what: `${request.typedLine}: a path longer than 100 bytes` };
  }
  return { kind: 'read', entries: tree.entries };
}

function describeMissingSource(request: CopyRequest, from: Side): Outcome {
  const isFolderKnown = knowsAllOf(from.view, parentDirectory(from.path));
  if (!isFolderKnown) {
    return { kind: 'unsupported', what: `${request.typedLine}: a file the simulator may not know` };
  }
  if (request.isIntoContainer) {
    return { kind: 'error', message: `lstat ${from.path}: no such file or directory` };
  }
  // The daemon names the path and the container as they were typed; only absolute paths were recorded.
  if (!from.typedPath.startsWith('/')) {
    return { kind: 'unsupported', what: `${request.typedLine}: a relative path that is missing` };
  }
  return {
    kind: 'error',
    message: `Error response from daemon: Could not find the file ${from.typedPath} in container ${request.typedContainer}`,
  };
}

type Placement = { kind: 'placed'; target: string } | Outcome;

/**
 * Where the copy goes. Into a folder that exists, under its own name; over a file that
 * exists, in its place; otherwise to the path itself, whose folder must exist.
 */
function placeCopy(entries: readonly CopiedEntry[], request: CopyRequest): Placement {
  const { from, to } = request;
  const isFolder = entries[0]?.entry.kind === 'directory';
  const existing = findEntry(to.view, to.path);
  if (existing?.kind === 'directory') {
    return from.typed.endsWith('/.')
      ? {
          kind: 'unsupported',
          what: `${request.typedLine}: the contents of a folder into a folder that exists`,
        }
      : { kind: 'placed', target: childPath(to.path, baseName(from.path)) };
  }
  if (existing !== null) {
    return isFolder
      ? { kind: 'error', message: 'cannot copy directory' }
      : { kind: 'placed', target: to.path };
  }
  const placement = placeNewPath(isFolder, request);
  return placement.kind === 'unsupported'
    ? { kind: 'unsupported', what: `${request.typedLine}: ${placement.what}` }
    : placement;
}

function placeNewPath(isFolder: boolean, request: CopyRequest): Placement {
  const { to, isIntoContainer } = request;
  const folderPath = parentDirectory(to.path);
  const folder = findEntry(to.view, folderPath);
  const endsWithSlash = to.typed.endsWith('/');
  if (!isIntoContainer && folder === null) {
    return {
      kind: 'error',
      message: `invalid output path: directory "${folderPath}" does not exist`,
    };
  }
  if (endsWithSlash) {
    return isFolder
      ? { kind: 'unsupported', what: 'a folder to a new path that ends with "/"' }
      : { kind: 'error', message: 'no such directory' };
  }
  if (folder === null) {
    return placeInMissingFolder(isFolder, request, folderPath);
  }
  if (folder.kind !== 'directory') {
    return isIntoContainer
      ? {
          kind: 'error',
          message: 'Error response from daemon: extraction point is not a directory',
        }
      : { kind: 'unsupported', what: 'a path below a file' };
  }
  if (!knowsAllOf(to.view, folderPath)) {
    return { kind: 'unsupported', what: 'a folder the simulator does not fully know' };
  }
  return { kind: 'placed', target: to.path };
}

/** "docker cp" makes no folders on the way to the new path. */
function placeInMissingFolder(
  isFolder: boolean,
  { to, typedContainer }: CopyRequest,
  folderPath: string,
): Placement {
  let nearest = parentDirectory(folderPath);
  while (findEntry(to.view, nearest) === null) {
    nearest = parentDirectory(nearest);
  }
  if (isFolder || !knowsAllOf(to.view, nearest)) {
    return { kind: 'unsupported', what: 'a path in a folder that does not exist' };
  }
  return {
    kind: 'error',
    message: `Error response from daemon: Could not find the file ${folderPath} in container ${typedContainer}`,
  };
}

/** The root replaces or joins its new folder, which changes; what is inside keeps its times. */
function writeTree(
  changes: FileChanges,
  target: string,
  entries: readonly CopiedEntry[],
  owner: string,
): void {
  for (const { relativePath, entry } of entries) {
    const copied: FileEntry = { ...entry, owner, group: owner };
    if (relativePath === '') {
      changes.write(target, copied);
    } else {
      changes.writeKeepingFolderTime(target + relativePath, copied);
    }
  }
}

function describeCopy(request: CopyRequest, entries: readonly CopiedEntry[]): string {
  const archive = formatDecimalSize(measureArchive(entries));
  const shownDestination = request.isIntoContainer
    ? request.to.typed
    : keepTrailingDotOrSlash(request.to.path, request.to.typed);
  const isFolderOut = !request.isIntoContainer && entries[0]?.entry.kind === 'directory';
  if (isFolderOut) {
    return `Successfully copied ${archive} to ${shownDestination}`;
  }
  const content = formatDecimalSize(measureContent(entries));
  return `Successfully copied ${content} (transferred ${archive}) to ${shownDestination}`;
}

/** Docker keeps a typed "." or "/" at the end, as in "/home/student/notes/.". */
function keepTrailingDotOrSlash(absolutePath: string, typed: string): string {
  const joined = absolutePath === '/' ? '' : absolutePath;
  if (typed === '.' || typed.endsWith('/.')) {
    return `${joined}/.`;
  }
  if (typed.endsWith('/') && absolutePath !== '/') {
    return `${absolutePath}/`;
  }
  return absolutePath;
}
