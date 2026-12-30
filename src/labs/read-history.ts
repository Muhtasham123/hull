import type { CommandRecord } from './lab-types';

/*
 * Helps the few tasks whose goal leaves no trace in the machine, such as reading a version
 * (10-curriculum.md, section 4). It knows less than the shell: quotes are not understood.
 */

/** The words of each command in a line, such as [["cd", "notes"], ["ls"]] for "cd notes && ls". */
export function splitCommands(line: string): string[][] {
  return line
    .split(/&&|\|\||[;|]/)
    .map((command) => command.split(/\s+/).filter((word) => word !== ''))
    .filter((words) => words.length > 0);
}

/** True when the line worked and one of its commands is the wanted one. */
export function hasRun(
  { line, exitCode }: CommandRecord,
  isWanted: (words: readonly string[]) => boolean,
): boolean {
  return exitCode === 0 && splitCommands(line).some(isWanted);
}
