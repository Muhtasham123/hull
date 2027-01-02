import { CATALOGUE_INDEX } from '../catalogue/catalogue-index';
import { HOST_COMMANDS } from '../commands/host/host-commands';
import { listProgramNames } from '../commands/in-container/programs';
import { DOCKER_COMMANDS } from '../commands/registry';
import { fileViewOf } from '../files/file-target';
import { compareInCLocale, listNames, lookUp } from '../files/file-view';
import { childPath, resolvePath } from '../files/paths';
import { activeSessionOf, SessionShell } from '../shell/session-shell';
import type { CommandDefinition, FileTarget, OptionDefinition } from '../types/command';
import type { Machine } from '../types/machine';

/*
 * Tab completion (01-product-spec.md, FR-11): command names, Docker's subcommands and
 * options, container and image names, and paths. It only offers what the simulator
 * runs, so Tab never leads to a "not supported" message.
 */

export interface Completion {
  /** Where the word being completed starts in the text before the cursor. */
  wordStart: number;
  /** Whole words that can take its place, sorted. A directory ends with "/". */
  candidates: string[];
  /** The longest start every candidate shares: what one press of Tab types. */
  sharedStart: string;
}

/** Bash starts a new command after these. */
const COMMAND_SEPARATORS = /\|\||&&|[|;]/g;
const REDIRECTIONS = new Set(['>', '>>', '<', '2>', '2>>']);
/** Built into the shell inside a container, so not in the list of its programs. */
const CONTAINER_SHELL_BUILTINS = ['cd', 'exit', 'export'];

export function suggestCompletions(textBeforeCursor: string, machine: Machine): Completion {
  const commandText = textAfterLastSeparator(textBeforeCursor);
  const current = /\S*$/.exec(commandText)?.[0] ?? '';
  const earlierWords = commandText
    .slice(0, commandText.length - current.length)
    .split(/\s+/)
    .filter((word) => word !== '');
  const candidates = [...new Set(findCandidates(earlierWords, current, machine))]
    .filter((candidate) => candidate.startsWith(current))
    .sort(compareInCLocale);
  return {
    wordStart: textBeforeCursor.length - current.length,
    candidates,
    sharedStart: sharedStartOf(candidates, current),
  };
}

function textAfterLastSeparator(text: string): string {
  let start = 0;
  for (const match of text.matchAll(COMMAND_SEPARATORS)) {
    start = match.index + match[0].length;
  }
  return text.slice(start);
}

function findCandidates(earlierWords: readonly string[], current: string, machine: Machine) {
  const [commandName] = earlierWords;
  if (commandName === undefined) {
    return listCommandNames(machine);
  }
  if (REDIRECTIONS.has(earlierWords.at(-1) ?? '')) {
    return listPaths(current, machine, 'all');
  }
  if (commandName === 'docker' && activeSessionOf(machine).kind === 'host') {
    return listDockerWords(earlierWords.slice(1), current, machine);
  }
  return listPaths(current, machine, commandName === 'cd' ? 'directories' : 'all');
}

function listCommandNames(machine: Machine): string[] {
  const session = activeSessionOf(machine);
  if (session.kind === 'host') {
    return [...HOST_COMMANDS.map((command) => command.name), 'docker'];
  }
  const container = machine.containers[session.containerId];
  if (container === undefined) {
    return [];
  }
  return [...listProgramNames(container), ...CONTAINER_SHELL_BUILTINS];
}

/** After "docker": the next word of a command's path, an option, or an object's name. */
function listDockerWords(words: readonly string[], current: string, machine: Machine): string[] {
  const found = findTypedCommand(words);
  if (found === null) {
    return listNextPathWords(words);
  }
  if (current.startsWith('-')) {
    return [...found.definition.options.map((option) => `--${option.name}`), '--help'];
  }
  const typed = readTypedArguments(words.slice(found.pathLength), found.definition);
  if (typed.openOption !== null) {
    return typed.openOption.completes === 'files' ? listPaths(current, machine, 'all') : [];
  }
  const { completes } = found.definition;
  if (completes === undefined) {
    return [];
  }
  const takesOnlyOneObject =
    found.definition.maxArguments !== null || found.definition.stopsAtFirstArgument === true;
  if (takesOnlyOneObject && typed.count > 0) {
    return [];
  }
  return completes === 'directories'
    ? listPaths(current, machine, 'directories')
    : listObjects(completes, machine);
}

/** The command with the longest path that the words start with, such as "image ls". */
function findTypedCommand(
  words: readonly string[],
): { definition: CommandDefinition; pathLength: number } | null {
  let best: { definition: CommandDefinition; pathLength: number } | null = null;
  for (const definition of DOCKER_COMMANDS) {
    for (const path of typedPathsAfterDocker(definition)) {
      const isTyped = path.every((part, index) => words[index] === part);
      if (isTyped && path.length > (best?.pathLength ?? 0)) {
        best = { definition, pathLength: path.length };
      }
    }
  }
  return best;
}

function listNextPathWords(words: readonly string[]): string[] {
  return DOCKER_COMMANDS.flatMap((definition) =>
    typedPathsAfterDocker(definition).flatMap((path) => {
      const startsTheSame = words.every((word, index) => path[index] === word);
      const next = path[words.length];
      return startsTheSame && next !== undefined ? [next] : [];
    }),
  );
}

function typedPathsAfterDocker(definition: CommandDefinition): (readonly string[])[] {
  return [definition.path, ...(definition.aliases ?? [])].map((path) => path.slice(1));
}

interface TypedArguments {
  /** How many arguments come before the word being completed. */
  count: number;
  /** The option whose value that word is, such as "--name", or null. */
  openOption: OptionDefinition | null;
}

function readTypedArguments(
  words: readonly string[],
  definition: CommandDefinition,
): TypedArguments {
  let count = 0;
  let openOption: OptionDefinition | null = null;
  for (const word of words) {
    const optionsHaveEnded = definition.stopsAtFirstArgument === true && count > 0;
    if (openOption !== null) {
      openOption = null;
    } else if (word.startsWith('-') && word !== '-' && !optionsHaveEnded) {
      openOption = findOpenOption(word, definition);
    } else {
      count += 1;
    }
  }
  return { count, openOption };
}

/** The option whose value is the next word, as in "-p 8080:80" or "--name web", or null. */
function findOpenOption(word: string, definition: CommandDefinition): OptionDefinition | null {
  if (word.startsWith('--')) {
    const option = definition.options.find((candidate) => `--${candidate.name}` === word);
    return option === undefined || option.kind === 'flag' ? null : option;
  }
  // In "-dp 8080:80" only the last letter can take the next word.
  const letters = [...word.slice(1)];
  for (const [index, letter] of letters.entries()) {
    const option = definition.options.find((candidate) => candidate.shortName === letter);
    if (option === undefined) {
      return null;
    }
    if (option.kind !== 'flag') {
      return index === letters.length - 1 ? option : null;
    }
  }
  return null;
}

function listObjects(kind: 'containers' | 'images' | 'catalogue', machine: Machine): string[] {
  switch (kind) {
    case 'containers':
      return Object.values(machine.containers).map((container) => container.name);
    case 'images':
      return Object.values(machine.images).flatMap((image) => image.tags);
    case 'catalogue':
      return CATALOGUE_INDEX.flatMap((entry) => [
        entry.repository,
        `${entry.repository}:${entry.tag}`,
      ]);
  }
}

/** Names in the directory the word points into, keeping what was typed before them. */
function listPaths(current: string, machine: Machine, wanted: 'all' | 'directories'): string[] {
  const session = activeSessionOf(machine);
  const target: FileTarget =
    session.kind === 'host'
      ? { kind: 'host' }
      : { kind: 'container', containerId: session.containerId };
  const view = fileViewOf(machine, target);
  const typedDirectory = current.slice(0, current.lastIndexOf('/') + 1);
  const homeDirectory = new SessionShell(machine, 0).homeDirectory();
  const directory = resolvePath(typedDirectory || '.', session.currentDirectory, homeDirectory);
  // Like bash, names that start with a dot only appear once a dot is typed.
  const showsHidden = current.slice(typedDirectory.length).startsWith('.');
  return listNames(view, directory)
    .filter((name) => showsHidden || !name.startsWith('.'))
    .flatMap((name) => {
      const found = lookUp(view, childPath(directory, name));
      const isDirectory = found.kind === 'found' && found.entry.kind === 'directory';
      if (wanted === 'directories' && !isDirectory) {
        return [];
      }
      return [`${typedDirectory}${name}${isDirectory ? '/' : ''}`];
    });
}

function sharedStartOf(candidates: readonly string[], current: string): string {
  const [first, ...others] = candidates;
  if (first === undefined) {
    return current;
  }
  let length = first.length;
  for (const other of others) {
    while (!other.startsWith(first.slice(0, length))) {
      length -= 1;
    }
  }
  return first.slice(0, length);
}
