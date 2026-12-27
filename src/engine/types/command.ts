import type { Machine } from './machine';
import type { CommandPlan } from './plan';

export interface OptionDefinition {
  /** Long name without dashes, such as "publish". */
  name: string;
  /** One letter, such as "p". */
  shortName?: string;
  kind: 'flag' | 'text' | 'number' | 'list' | 'key-value';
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
}
