import type { Machine } from './machine';
import type { CommandPlan } from './plan';

export interface OptionDefinition {
  /** Long name without dashes, such as "publish". */
  name: string;
  /** One letter, such as "p". */
  shortName?: string;
  /**
   * How the value is read. "size" takes memory sizes such as "512m", "decimal" takes
   * numbers such as "1.5" and "filter" takes "name=value". A "list", "key-value" or
   * "filter" option keeps every value it is given.
   */
  kind: 'flag' | 'text' | 'number' | 'list' | 'key-value' | 'size' | 'decimal' | 'filter';
  /** Shown in help, such as "string" or "list". */
  valueLabel?: string;
  /** Set when the value is a file on the student's computer, so that Tab offers those. */
  completes?: 'files';
  description: string;
}

export interface CommandDefinition {
  /** Full path, such as ["docker", "volume", "create"]. */
  path: readonly string[];
  /** Other paths that run the same command. */
  aliases?: readonly (readonly string[])[];
  /** True for "docker build", whose messages say "docker buildx build" whatever was typed. */
  printsMainPath?: true;
  summary: string;
  usage: string;
  options: readonly OptionDefinition[];
  minArguments: number;
  maxArguments: number | null;
  /** True for "docker run", "docker create" and "docker exec": options end at the first argument. */
  stopsAtFirstArgument?: boolean;
  /**
   * What Tab offers for the arguments: container names, local images, the images of the
   * simulated registry, or folders. Only the first argument when the command takes a fixed
   * number.
   */
  completes?: 'containers' | 'images' | 'catalogue' | 'directories';
  plan: (input: ParsedCommand, context: CommandContext) => CommandPlan;
}

export interface ParsedCommand {
  arguments: readonly string[];
  options: Readonly<Record<string, OptionValue>>;
}

export type OptionValue = boolean | string | number | readonly string[];

export interface CommandContext {
  machine: Machine;
  nowMs: number;
  /** Text piped in from the command on the left, or null. */
  stdin: string | null;
  /**
   * The command as Docker names it in messages, such as "docker container run" when
   * the student typed that instead of "docker run".
   */
  commandPath: string;
  /** Width of the terminal. "docker images" aligns its legend to it. */
  terminalColumns: number;
  /** False when the output goes into a pipe or a file. "docker images" then leaves out its legend. */
  isTerminal: boolean;
}

/** Whose files a shell command reads and changes. */
export type FileTarget = { kind: 'host' } | { kind: 'container'; containerId: string };

/**
 * The programs that answer a shell command, which decide its messages: GNU on the
 * host and in Debian or Ubuntu images, BusyBox in Alpine and BusyBox images.
 */
export type ToolSet = 'gnu' | 'busybox';

/** The shell that reads the line. BusyBox's "sh" is ash; the "sh" of Debian and Ubuntu is dash. */
export type ShellKind = 'bash' | 'ash' | 'dash';

/** A command of the shell itself or a program on the computer, such as "ls" or "grep". */
export interface ShellCommand {
  name: string;
  /** "words" are the expanded words after the command name. */
  plan: (words: readonly string[], context: ShellCommandContext) => CommandPlan;
}

export interface ShellCommandContext {
  machine: Machine;
  nowMs: number;
  /** Text piped or redirected in, or null when the command reads the keyboard. */
  stdin: string | null;
  files: FileTarget;
  tools: ToolSet;
  shellKind: ShellKind;
  /** True inside "sh -c '...'", where the shell's messages name the line. */
  runsShellLine: boolean;
  currentDirectory: string;
  homeDirectory: string;
  user: string;
  hostname: string;
  /** What the shell passes to its programs, in the order "env" prints it. */
  env: Readonly<Record<string, string>>;
  /** Set without "export", so only the shell sees them. */
  shellVariables: Readonly<Record<string, string>>;
  /** False when the simulator cannot follow what the new value changes. */
  canSet: (name: string, value: string) => boolean;
  terminalColumns: number;
  /** False when the output goes into a pipe or a file. "ls" prints columns only to a terminal. */
  isTerminal: boolean;
  /** The lines the host's bash remembers, oldest first, this one last. Empty in a container. */
  history: readonly string[];
  /** Plans another command, word by word, on a given machine, for "xargs". */
  planWords: (words: readonly string[], stdin: string | null, machine: Machine) => CommandPlan;
}
