import { planDockerCommand } from '../commands/docker/plan-docker-command';
import { DOCKER_COMMANDS } from '../commands/registry';
import { expandWords } from '../shell/expansion';
import { parseLine } from '../shell/parser';
import { applyEvents } from '../state/apply-event';
import { createMachine } from '../state/create-machine';
import type { Machine } from '../types/machine';
import type { CommandPlan, OutputLine } from '../types/plan';
import { assertMachineIsValid } from './assert-machine-is-valid';
import { TEST_NOW_MS, TEST_SEED } from './machine-with';

export interface DockerRun {
  plan: CommandPlan;
  /** What was left on the screen, stdout and stderr together, one entry per line. */
  lines: string[];
  stdout: string[];
  stderr: string[];
  exitCode: number;
}

/**
 * Types "docker ..." lines one after the other, as in a recording, and checks the
 * machine after every step. The clock only moves when a test says so.
 */
const DEFAULT_TERMINAL_COLUMNS = 80;

export class DockerSession {
  machine: Machine;
  nowMs: number;

  /** Width of the simulated terminal. The recordings used 160 columns. */
  terminalColumns: number;

  constructor(
    options: { seed?: string; nowMs?: number; machine?: Machine; terminalColumns?: number } = {},
  ) {
    this.nowMs = options.nowMs ?? TEST_NOW_MS;
    this.machine = options.machine ?? createMachine(options.seed ?? TEST_SEED, this.nowMs);
    this.terminalColumns = options.terminalColumns ?? DEFAULT_TERMINAL_COLUMNS;
  }

  /** Runs a line. "isTerminal" is false for output that goes into a pipe, as in some recordings. */
  run(line: string, options: { isTerminal?: boolean } = {}): DockerRun {
    const plan = planDockerCommand(
      readWords(line),
      {
        machine: this.machine,
        nowMs: this.nowMs,
        stdin: null,
        terminalColumns: this.terminalColumns,
        isTerminal: options.isTerminal ?? true,
      },
      DOCKER_COMMANDS,
    );
    for (const step of plan.steps) {
      this.machine = applyEvents(this.machine, step.events);
      assertMachineIsValid(this.machine);
    }
    const output = plan.steps.flatMap((step) => step.output);
    return {
      plan,
      lines: showOnScreen(output),
      stdout: showOnScreen(output.filter((outputLine) => outputLine.stream === 'stdout')),
      stderr: showOnScreen(output.filter((outputLine) => outputLine.stream === 'stderr')),
      exitCode: plan.exitCode,
    };
  }

  /** Moves the clock on, as the time between two typed lines. */
  wait(durationMs: number): void {
    this.nowMs += durationMs;
  }
}

/** The words of a line with one command, with quotes removed as Bash does. */
function readWords(line: string): string[] {
  const parsed = parseLine(line);
  if (parsed.kind !== 'parsed' || parsed.items.length !== 1) {
    throw new Error(`DockerSession runs one simple command, not "${line}".`);
  }
  const [command] = parsed.items[0]?.pipeline.commands ?? [];
  if (command === undefined || parsed.items[0]?.pipeline.commands.length !== 1) {
    throw new Error(`DockerSession runs one simple command, not "${line}".`);
  }
  return expandWords(command.words, {
    readVariable: () => undefined,
    homeDirectory: '/home/student',
    substitute: () => {
      throw new Error('DockerSession does not run $(...).');
    },
  });
}

/**
 * The lines as a terminal leaves them: a line with the key of an earlier one replaces
 * it in place, the way "docker pull" redraws its progress.
 */
export function showOnScreen(output: readonly OutputLine[]): string[] {
  const screen: string[] = [];
  const rowOfKey = new Map<string, number>();
  let isLineOpen = false;
  for (const outputLine of output) {
    const row = outputLine.replaceKey === null ? undefined : rowOfKey.get(outputLine.replaceKey);
    if (row !== undefined) {
      screen[row] = outputLine.text;
      continue;
    }
    if (isLineOpen) {
      screen[screen.length - 1] += outputLine.text;
    } else {
      screen.push(outputLine.text);
    }
    if (outputLine.replaceKey !== null) {
      rowOfKey.set(outputLine.replaceKey, screen.length - 1);
    }
    isLineOpen = !outputLine.hasNewline;
  }
  return screen;
}

/** What real Docker prints. Hints are ours, so a recording has none. */
export function withoutHints(lines: readonly string[]): string[] {
  return lines.filter((line) => !line.startsWith('hint: '));
}

/** Long lines as the recording terminal showed them: wrapped at its width. */
export function wrapAt(lines: readonly string[], columns: number): string[] {
  return lines.flatMap((text) => {
    const characters = [...text];
    if (characters.length <= columns) {
      return [text];
    }
    const pieces: string[] = [];
    for (let start = 0; start < characters.length; start += columns) {
      pieces.push(characters.slice(start, start + columns).join(''));
    }
    return pieces;
  });
}
