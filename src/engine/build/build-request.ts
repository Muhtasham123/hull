import { fullName, readImageReference, shortName } from '../commands/docker/image-reference';
import { findEntry, hostFileView } from '../files/file-view';
import type { FileView } from '../files/file-view';
import { baseName, childPath, parentDirectory, resolvePath } from '../files/paths';
import type { ParsedCommand } from '../types/command';
import type { Machine } from '../types/machine';

/** The options of "docker build". Texts from docs/real-output/24-dockerfile-errors.md. */

export interface BuildTag {
  /** As the machine keeps it, such as "app:latest". */
  name: string;
  /** "docker.io/library/app:latest" */
  fullName: string;
}

export interface BuildRequest {
  contextFolder: string;
  dockerfilePath: string;
  /** As messages name it, without its folder. */
  dockerfileName: string;
  tags: BuildTag[];
  buildArgs: Record<string, string>;
  target: string | null;
  usesCache: boolean;
  screen: 'auto' | 'plain' | 'quiet';
}

export type RequestReading =
  | { kind: 'request'; request: BuildRequest }
  /** Docker's words. "isBeforeBuild" when not even an empty list of steps is shown. */
  | { kind: 'wrong'; message: string; isBeforeBuild: boolean }
  | { kind: 'unsupported'; what: string };

const SCREENS: Readonly<Record<string, BuildRequest['screen']>> = {
  auto: 'auto',
  tty: 'auto',
  plain: 'plain',
  quiet: 'quiet',
};
const KNOWN_BUT_NOT_SIMULATED_SCREENS = ['rawjson'];
const REMOTE_CONTEXT = /^(?:-$|[a-z+]+:\/\/|git@|github\.com\/)/;

export function readBuildRequest(parsed: ParsedCommand, machine: Machine): RequestReading {
  const [typedContext = ''] = parsed.arguments;
  const progress = textOption(parsed, 'progress') ?? 'auto';
  if (REMOTE_CONTEXT.test(typedContext)) {
    return { kind: 'unsupported', what: `docker build ${typedContext}` };
  }
  if (KNOWN_BUT_NOT_SIMULATED_SCREENS.includes(progress)) {
    return { kind: 'unsupported', what: `docker build --progress=${progress}` };
  }
  const screen = SCREENS[progress];
  if (screen === undefined) {
    const message = `ERROR: invalid progress mode ${progress}`;
    return { kind: 'wrong', message, isBeforeBuild: true };
  }
  const tags = readTags(listOption(parsed, 'tag'));
  if (typeof tags === 'string') {
    return wrongRequest(tags);
  }
  const places = readPlaces(typedContext, textOption(parsed, 'file'), machine);
  if (places.kind !== 'places') {
    return places;
  }
  return {
    kind: 'request',
    request: {
      contextFolder: places.contextFolder,
      dockerfilePath: places.dockerfilePath,
      dockerfileName: baseName(places.dockerfilePath),
      tags,
      buildArgs: readBuildArgs(listOption(parsed, 'build-arg'), machine),
      target: textOption(parsed, 'target'),
      usesCache: parsed.options['no-cache'] !== true,
      screen: parsed.options['quiet'] === true ? 'quiet' : screen,
    },
  };
}

function wrongRequest(message: string): RequestReading {
  return { kind: 'wrong', message: `ERROR: failed to build: ${message}`, isBeforeBuild: false };
}

/** The tags without repeats, or the message about a wrong one. */
function readTags(typedTags: readonly string[]): BuildTag[] | string {
  const tags = new Map<string, BuildTag>();
  for (const typed of typedTags) {
    const reading = readImageReference(typed);
    if (reading.kind !== 'name') {
      // Docker names the repository here without "library/", unlike "docker run" does.
      const reason =
        reading.kind === 'invalid' && reading.message.includes('must be lowercase')
          ? 'repository name must be lowercase'
          : 'invalid reference format';
      return `invalid tag "${typed}": ${reason}`;
    }
    const name = shortName(reading.reference);
    tags.set(name, { name, fullName: fullName(reading.reference) });
  }
  return [...tags.values()];
}

interface Places {
  kind: 'places';
  contextFolder: string;
  dockerfilePath: string;
}

function readPlaces(
  typedContext: string,
  typedFile: string | null,
  machine: Machine,
): Places | RequestReading {
  const { currentDirectory, env } = machine.sessions[0];
  const homeDirectory = env['HOME'] ?? '/';
  const view = hostFileView(machine);
  const contextFolder = resolvePath(typedContext, currentDirectory, homeDirectory);
  if (findEntry(view, contextFolder)?.kind !== 'directory') {
    return wrongRequest(`unable to prepare context: path "${typedContext}" not found`);
  }
  if (typedFile === '-') {
    return { kind: 'unsupported', what: 'docker build -f -' };
  }
  const dockerfilePath =
    typedFile === null
      ? childPath(contextFolder, 'Dockerfile')
      : resolvePath(typedFile, currentDirectory, homeDirectory);
  const missingFolder = findMissingFolder(view, parentDirectory(dockerfilePath));
  if (missingFolder !== null) {
    const start = childPath(currentDirectory, '');
    const shown = missingFolder.startsWith(start)
      ? missingFolder.slice(start.length)
      : missingFolder;
    return wrongRequest(`resolve : lstat ${shown}: no such file or directory`);
  }
  if (findEntry(view, `${dockerfilePath}.dockerignore`) !== null) {
    return { kind: 'unsupported', what: `${baseName(dockerfilePath)}.dockerignore` };
  }
  return { kind: 'places', contextFolder, dockerfilePath };
}

/** The first folder of the path that does not exist. */
function findMissingFolder(view: FileView, folder: string): string | null {
  if (folder === '/' || findEntry(view, folder)?.kind === 'directory') {
    return null;
  }
  return findMissingFolder(view, parentDirectory(folder)) ?? folder;
}

/** "--build-arg NAME" without a value takes the one of the shell, if it has one. */
function readBuildArgs(typed: readonly string[], machine: Machine): Record<string, string> {
  const args: Record<string, string> = {};
  for (const text of typed) {
    const equals = text.indexOf('=');
    const name = equals === -1 ? text : text.slice(0, equals);
    const value = equals === -1 ? machine.sessions[0].env[name] : text.slice(equals + 1);
    if (value !== undefined) {
      args[name] = value;
    }
  }
  return args;
}

function textOption({ options }: ParsedCommand, name: string): string | null {
  const value = options[name];
  return typeof value === 'string' ? value : null;
}

function listOption({ options }: ParsedCommand, name: string): readonly string[] {
  const value = options[name];
  return Array.isArray(value) ? value : [];
}
