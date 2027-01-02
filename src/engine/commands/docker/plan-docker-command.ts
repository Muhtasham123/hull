import { createLine, PlanBuilder } from '../../plan/plan-builder';
import type { CommandContext, CommandDefinition, OptionDefinition } from '../../types/command';
import type { Machine } from '../../types/machine';
import type { CommandPlan } from '../../types/plan';
import { readKnownFlags } from '../known-flags';
import type { OptionParseResult } from '../option-parser';
import { parseOptions } from '../option-parser';
import type { CommandEntry } from '../registry';
import { DOCKER_COMMANDS, indexCommands, listTypedPaths } from '../registry';
import {
  describeArgumentCountError,
  planFlagError,
  planUnknownCommand,
  planUnsupported,
} from './errors';
import { findHelpText, planHelp, readCommandListing, renameUsage } from './help';

/*
 * Turns the words of a "docker ..." command into a plan: reads the options in front of
 * the command, finds the command, reads its options and arguments, and then lets the
 * command's own handler plan the rest. Every text here is copied from
 * docs/real-output/06-help-and-flags.md.
 */

export type DockerCallContext = Omit<CommandContext, 'commandPath'>;

/** The usage line Docker prints after a flag error in front of the command. */
const ROOT_USAGE = 'docker [OPTIONS] COMMAND [ARG...]';
const VERSION_LINE = 'Docker version 29.10.2, build 57d3ebd';

const ROOT_OPTIONS: readonly OptionDefinition[] = [
  {
    name: 'version',
    shortName: 'v',
    kind: 'flag',
    description: 'Print version information and quit',
  },
];

const ROOT_HELP = requireHelpText(['docker'], 'docker');
const ROOT_LISTING = readCommandListing(ROOT_HELP);
const TOP_LEVEL_NAMES = new Set(ROOT_LISTING.map((entry) => entry.name));
/** Groups such as "container" and "network", which hold commands of their own. */
const GROUP_NAMES = new Set(
  ROOT_LISTING.filter(
    (entry) => entry.section === 'Management Commands' || entry.section === 'Swarm Commands',
  ).map((entry) => entry.name),
);
/** Plugins such as "compose" print their own errors, which the simulator does not copy yet. */
const PLUGIN_NAMES = new Set(
  ROOT_LISTING.filter((entry) => entry.isPlugin).map((entry) => entry.name),
);
/** Both belong to the same program, which builds images. */
const BUILD_GROUPS = new Set(['docker buildx', 'docker builder']);
/** Swarm groups that Docker hides from its help until the computer joins a swarm. */
const HIDDEN_SWARM_GROUPS = new Set(['node', 'service', 'stack']);

const AS_ASKED = { stream: 'stdout', deprecationNoteStream: null } as const;
const WITHOUT_COMMAND = { stream: 'stderr', deprecationNoteStream: null } as const;

/** Plans a command line whose first word is "docker". */
export function planDockerCommand(
  words: readonly string[],
  context: DockerCallContext,
  commands: readonly CommandDefinition[] = DOCKER_COMMANDS,
): CommandPlan {
  const { machine } = context;
  const root = parseOptions({
    words: words.slice(1),
    options: ROOT_OPTIONS,
    readKnownFlags: () => readKnownFlags(ROOT_HELP),
    stopsAtFirstArgument: true,
  });
  if (root.kind !== 'parsed') {
    return planOptionProblem(root, context, {
      commandPath: 'docker',
      usage: ROOT_USAGE,
      readHelpText: () => ROOT_HELP,
    });
  }
  if (root.parsed.options['version'] === true) {
    return planPrint(context, VERSION_LINE);
  }
  const commandWords = root.parsed.arguments;
  if (commandWords.length === 0) {
    return planHelp(machine, ROOT_HELP, WITHOUT_COMMAND);
  }
  const index = indexCommands(commands);
  if (commandWords[0] === 'help') {
    return planHelpCommand(commandWords.slice(1), context, index);
  }
  const resolution = resolveCommand(commandWords, index);
  switch (resolution.kind) {
    case 'command':
      return planKnownCommand(resolution.entry, resolution.remainingWords, context);
    case 'group':
      return planGroup(resolution.groupPath, resolution.remainingWords, context);
    case 'unsupported':
      return planUnsupported(machine, resolution.typedPath);
    case 'unknown':
      return planUnknownCommand(machine, resolution.typedPath, resolution.groupPath);
    case 'unknown-build-command':
      return planUnknownBuildCommand(machine, resolution.groupPath, resolution.name);
  }
}

type Resolution =
  | { kind: 'command'; entry: CommandEntry; remainingWords: readonly string[] }
  /** A group such as "docker container" with no command after it. */
  | { kind: 'group'; groupPath: string; remainingWords: readonly string[] }
  | { kind: 'unsupported'; typedPath: string }
  | { kind: 'unknown'; typedPath: string; groupPath: string }
  /** "docker buildx nope", which has an error of its own. */
  | { kind: 'unknown-build-command'; groupPath: string; name: string };

/** Works out which command the first words name. */
function resolveCommand(
  words: readonly string[],
  index: ReadonlyMap<string, CommandEntry>,
): Resolution {
  const [first = '', second, ...afterSecond] = words;
  const isGroup = GROUP_NAMES.has(first) || HIDDEN_SWARM_GROUPS.has(first);
  if (!isGroup) {
    const typedPath = `docker ${first}`;
    const entry = index.get(typedPath);
    if (entry !== undefined) {
      return { kind: 'command', entry, remainingWords: words.slice(1) };
    }
    return TOP_LEVEL_NAMES.has(first)
      ? { kind: 'unsupported', typedPath }
      : { kind: 'unknown', typedPath, groupPath: 'docker' };
  }
  const groupPath = `docker ${first}`;
  if (second === undefined || second.startsWith('-')) {
    return { kind: 'group', groupPath, remainingWords: words.slice(1) };
  }
  const typedPath = `${groupPath} ${second}`;
  const entry = index.get(typedPath);
  if (entry !== undefined) {
    return { kind: 'command', entry, remainingWords: afterSecond };
  }
  return resolveMissingSubcommand(first, second);
}

/** A command inside a group that the simulator does not have: real or unknown? */
function resolveMissingSubcommand(groupName: string, name: string): Resolution {
  const groupPath = `docker ${groupName}`;
  const typedPath = `${groupPath} ${name}`;
  const groupHelp = findHelpText([groupPath], groupPath);
  if (groupHelp === null) {
    // Without a recorded help we cannot tell, so we never call a real command unknown.
    return { kind: 'unsupported', typedPath };
  }
  const isListed = readCommandListing(groupHelp).some((entry) => entry.name === name);
  if (isListed) {
    return { kind: 'unsupported', typedPath };
  }
  if (BUILD_GROUPS.has(groupPath)) {
    return { kind: 'unknown-build-command', groupPath, name };
  }
  // A plugin words its own "unknown command" error, so say only what we know.
  return PLUGIN_NAMES.has(groupName)
    ? { kind: 'unsupported', typedPath: groupPath }
    : { kind: 'unknown', typedPath, groupPath };
}

/** "docker container" on its own, or with --help, prints the list of its commands. */
function planGroup(
  groupPath: string,
  words: readonly string[],
  context: DockerCallContext,
): CommandPlan {
  const { machine } = context;
  const groupHelp = findHelpText([groupPath], groupPath);
  if (groupHelp === null) {
    return planUnsupported(machine, groupPath);
  }
  const result = parseOptions({
    words,
    options: [],
    readKnownFlags: () => [],
    stopsAtFirstArgument: true,
  });
  if (result.kind !== 'parsed') {
    return planOptionProblem(result, context, {
      commandPath: groupPath,
      usage: groupPath,
      readHelpText: () => groupHelp,
    });
  }
  if (BUILD_GROUPS.has(groupPath)) {
    return planHelp(machine, groupHelp, AS_ASKED);
  }
  if (PLUGIN_NAMES.has(groupPath.replace('docker ', ''))) {
    return planUnsupported(machine, groupPath);
  }
  return planHelp(machine, groupHelp, WITHOUT_COMMAND);
}

/** As recorded in docs/real-output/26-built-images.md: the whole help, then the error. */
function planUnknownBuildCommand(machine: Machine, groupPath: string, name: string): CommandPlan {
  const help = requireHelpText([groupPath], groupPath);
  return new PlanBuilder(machine).fail(`${help}\nERROR: unknown command: "${name}"`, 1);
}

/** Reads the options and arguments of a command the simulator has, then plans it. */
function planKnownCommand(
  entry: CommandEntry,
  words: readonly string[],
  context: DockerCallContext,
): CommandPlan {
  const { definition, commandPath } = entry;
  const readHelpText = (): string => requireHelpText(helpPathsOf(entry), commandPath);
  const usage = renameUsage(definition.usage, definition.path.join(' '), commandPath);
  const result = parseOptions({
    words,
    options: definition.options,
    readKnownFlags: () => readKnownFlags(readHelpText()),
    stopsAtFirstArgument: definition.stopsAtFirstArgument === true,
  });
  if (result.kind !== 'parsed') {
    return planOptionProblem(result, context, { commandPath, usage, readHelpText });
  }
  const argumentCount = result.parsed.arguments.length;
  const countError = describeArgumentCountError(definition, argumentCount, commandPath, usage);
  if (countError !== null) {
    // The program behind "docker build" marks its own errors.
    const mark = definition.printsMainPath === true ? 'ERROR: ' : '';
    return new PlanBuilder(context.machine).fail(`${mark}${countError}`, 1);
  }
  return definition.plan(result.parsed, { ...context, commandPath });
}

interface CommandText {
  commandPath: string;
  usage: string;
  /** The help texts are loaded on demand, so only a command that needs one asks for it. */
  readHelpText: () => string;
}

/** Help, a flag error, or a real flag the simulator does not have. */
function planOptionProblem(
  result: Exclude<OptionParseResult, { kind: 'parsed' }>,
  context: DockerCallContext,
  command: CommandText,
): CommandPlan {
  const { machine } = context;
  switch (result.kind) {
    case 'help':
      return planHelp(machine, command.readHelpText(), {
        stream: 'stdout',
        deprecationNoteStream: describeNoteStream(result.isDeprecatedShorthand, command),
      });
    case 'flag-error':
      return planFlagError(machine, result.message, command.commandPath, command.usage);
    case 'unsupported-flag':
      return planUnsupported(machine, `${command.commandPath} --${result.flagName}`);
  }
}

function describeNoteStream(
  isDeprecatedShorthand: boolean,
  command: CommandText,
): 'stdout' | 'stderr' | null {
  if (!isDeprecatedShorthand) {
    return null;
  }
  return command.commandPath === 'docker' ? 'stderr' : 'stdout';
}

/** "docker help run" prints the same as "docker run --help". */
function planHelpCommand(
  words: readonly string[],
  context: DockerCallContext,
  index: ReadonlyMap<string, CommandEntry>,
): CommandPlan {
  const { machine } = context;
  if (words.length === 0) {
    return planHelp(machine, ROOT_HELP, AS_ASKED);
  }
  const resolution = resolveCommand(words, index);
  switch (resolution.kind) {
    case 'command':
      return planHelpOfCommand(resolution.entry, resolution.remainingWords, context);
    case 'group':
      return planHelpOfGroup(resolution.groupPath, resolution.remainingWords, context);
    case 'unsupported':
    case 'unknown-build-command':
      return planUnsupported(machine, `docker help ${words.join(' ')}`);
    case 'unknown':
      // Docker names only the words it could not match to a command.
      return planUnknownHelpTopic(
        context,
        resolution.groupPath === 'docker' ? words : words.slice(1),
      );
  }
}

function planHelpOfCommand(
  entry: CommandEntry,
  extraWords: readonly string[],
  context: DockerCallContext,
): CommandPlan {
  if (extraWords.length > 0) {
    return planUnknownHelpTopic(context, extraWords);
  }
  const helpText = requireHelpText(helpPathsOf(entry), entry.commandPath);
  return planHelp(context.machine, helpText, AS_ASKED);
}

function planHelpOfGroup(
  groupPath: string,
  extraWords: readonly string[],
  context: DockerCallContext,
): CommandPlan {
  if (extraWords.length > 0) {
    return planUnknownHelpTopic(context, extraWords);
  }
  const groupHelp = findHelpText([groupPath], groupPath);
  if (groupHelp === null) {
    return planUnsupported(context.machine, `docker help ${groupPath.replace('docker ', '')}`);
  }
  return planHelp(context.machine, groupHelp, AS_ASKED);
}

function planUnknownHelpTopic(context: DockerCallContext, words: readonly string[]): CommandPlan {
  return new PlanBuilder(context.machine).fail(`unknown help topic: ${words.join(' ')}`, 1);
}

function planPrint(context: DockerCallContext, text: string): CommandPlan {
  const builder = new PlanBuilder(context.machine);
  builder.addStep({ title: 'Print', output: [createLine(text)] });
  return builder.succeed();
}

/** The same help can be recorded under any of these. */
function helpPathsOf({ definition, typedPath }: CommandEntry): string[] {
  return [typedPath, ...listTypedPaths(definition)];
}

function requireHelpText(recordedPaths: readonly string[], commandPath: string): string {
  const helpText = findHelpText(recordedPaths, commandPath);
  if (helpText === null) {
    throw new Error(`No help text is recorded for ${commandPath}.`);
  }
  return helpText;
}
