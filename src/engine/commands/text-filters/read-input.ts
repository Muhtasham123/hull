import { fileViewOf } from '../../files/file-target';
import { lookUp } from '../../files/file-view';
import { resolvePath } from '../../files/paths';
import type { ShellCommandContext } from '../../types/command';

export type InputResult =
  | { kind: 'read'; inputs: NamedInput[] }
  /** Something the simulator cannot read, such as the keyboard or an unknown file. */
  | { kind: 'unsupported'; what: string };

export interface NamedInput {
  /** The file name as typed, or null for text piped in. */
  name: string | null;
  text: string;
}

/**
 * The text a filter works on: the files named, or else what was piped in. A filter
 * with neither would wait for the keyboard, which the simulated terminal cannot give.
 */
export function readInput(
  command: string,
  typedFiles: readonly string[],
  context: ShellCommandContext,
): InputResult {
  if (typedFiles.length === 0) {
    return context.stdin === null
      ? { kind: 'unsupported', what: `${command} without a file or a pipe` }
      : { kind: 'read', inputs: [{ name: null, text: context.stdin }] };
  }
  const view = fileViewOf(context.machine, context.files);
  const inputs: NamedInput[] = [];
  for (const typed of typedFiles) {
    const path = resolvePath(typed, context.currentDirectory, context.homeDirectory);
    const found = lookUp(view, path);
    // A missing file has its own message in each program, which was not recorded.
    if (found.kind !== 'found' || found.entry.kind !== 'file' || found.entry.content === null) {
      return { kind: 'unsupported', what: `${command} ${typed}` };
    }
    inputs.push({ name: typed, text: found.entry.content });
  }
  return { kind: 'read', inputs };
}

/** The lines of a text. A last line without a newline still counts as a line. */
export function linesOf(text: string): string[] {
  if (text === '') {
    return [];
  }
  const lines = text.split('\n');
  if (lines.at(-1) === '') {
    lines.pop();
  }
  return lines;
}

export function joinAsLines(lines: readonly string[]): string {
  return lines.map((line) => `${line}\n`).join('');
}
