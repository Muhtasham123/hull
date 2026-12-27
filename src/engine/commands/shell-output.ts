import { PlanBuilder } from '../plan/plan-builder';
import type { MachineEvent } from '../types/events';
import type { Machine } from '../types/machine';
import type { CommandPlan, OutputLine } from '../types/plan';

interface OutputChunk {
  stream: OutputLine['stream'];
  text: string;
}

/**
 * Collects what a shell command prints, as text with its own newlines, in the order
 * it is printed. "cat a.txt nope b.txt" prints a, then an error, then b.
 */
export class ShellOutput {
  private readonly chunks: OutputChunk[] = [];

  /** Prints text to stdout. Add the newline yourself, as a program does. */
  out(text: string): void {
    this.chunks.push({ stream: 'stdout', text });
  }

  /** Prints one line to stderr. */
  error(line: string): void {
    this.chunks.push({ stream: 'stderr', text: `${line}\n` });
  }

  toLines(): OutputLine[] {
    return this.chunks.flatMap((chunk) => splitIntoLines(chunk.text, chunk.stream));
  }
}

export interface ShellResult {
  output: ShellOutput;
  exitCode: number;
  events?: MachineEvent[];
  /** Short name of the step, such as "List files". */
  title: string;
  narration?: string | null;
}

/** A plan of one step, the way a quick shell command runs. */
export function planShellResult(machine: Machine, result: ShellResult): CommandPlan {
  const builder = new PlanBuilder(machine);
  builder.addStep({
    title: result.title,
    narration: result.narration ?? null,
    events: result.events ?? [],
    output: result.output.toLines(),
  });
  const plan = builder.succeed();
  return { ...plan, exitCode: result.exitCode };
}

/** Text as lines. A last piece without a newline becomes a line with hasNewline false. */
export function splitIntoLines(text: string, stream: OutputLine['stream']): OutputLine[] {
  if (text === '') {
    return [];
  }
  const pieces = text.split('\n');
  const endsWithNewline = pieces.at(-1) === '';
  if (endsWithNewline) {
    pieces.pop();
  }
  return pieces.map((piece, index) => ({
    stream,
    text: piece,
    tone: stream === 'stderr' ? 'error' : 'normal',
    replaceKey: null,
    hasNewline: endsWithNewline || index < pieces.length - 1,
  }));
}

/** The text a pipe or a file receives from these lines. */
export function joinLines(lines: readonly OutputLine[]): string {
  return lines.map((line) => (line.hasNewline ? `${line.text}\n` : line.text)).join('');
}
