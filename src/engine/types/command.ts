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
  description: string;
}

export interface CommandDefinition {
  /** Full path, such as ["docker", "volume", "create"]. */
  path: readonly string[];
  /** Other paths that run the same command. */
  aliases?: readonly (readonly string[])[];
  summary: string;
  usage: string;
  options: readonly OptionDefinition[];
  minArguments: number;
  maxArguments: number | null;
  /** True for "docker run", "docker create" and "docker exec": options end at the first argument. */
  stopsAtFirstArgument?: boolean;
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
}
