import { joinLines } from '../commands/shell-output';
import type { ShellCommand, ShellCommandContext } from '../types/command';
import type { Machine } from '../types/machine';
import type { CommandPlan } from '../types/plan';
import { TEST_NOW_MS } from './machine-with';

/** The recordings were made in a terminal 160 columns wide. */
export const RECORDED_TERMINAL_COLUMNS = 160;

/** A context for a command typed in the host's terminal, as in the recordings. */
export function hostCommandContext(
  machine: Machine,
  overrides: Partial<ShellCommandContext> = {},
): ShellCommandContext {
  const host = machine.sessions[0];
  return {
    machine,
    nowMs: TEST_NOW_MS,
    stdin: null,
    files: { kind: 'host' },
    tools: 'gnu',
    shellKind: 'bash',
    runsShellLine: false,
    currentDirectory: host.currentDirectory,
    homeDirectory: host.env['HOME'] ?? '/home/student',
    user: host.user,
    hostname: host.hostname,
    env: host.env,
    shellVariables: host.shellVariables,
    canSet: () => true,
    terminalColumns: RECORDED_TERMINAL_COLUMNS,
    isTerminal: true,
    history: [],
    planWords: () => {
      throw new Error('planWords is not set in this test context');
    },
    ...overrides,
  };
}

export interface ShellRun {
  plan: CommandPlan;
  stdout: string;
  stderr: string;
}

/** Plans one command and returns what it prints, split by stream. */
export function runShellCommand(
  command: ShellCommand,
  words: readonly string[],
  context: ShellCommandContext,
): ShellRun {
  const plan = command.plan(words, context);
  const lines = plan.steps.flatMap((step) => step.output);
  return {
    plan,
    stdout: joinLines(lines.filter((line) => line.stream === 'stdout')),
    stderr: joinLines(lines.filter((line) => line.stream === 'stderr')),
  };
}
