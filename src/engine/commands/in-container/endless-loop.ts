import { plainTextOf, usesKeywords } from '../../shell/keywords';
import { parseLine } from '../../shell/parser';
import type { ListItem } from '../../shell/parser';

/*
 * "while true; do echo tick; sleep 1; done" as the whole line of "sh -c". It is the only
 * loop the simulator runs, because containers in examples often use it to stay busy. The
 * recording is in docs/real-output/21-starts-loops-and-ports.md.
 */

/** Commands that would end or change the loop from inside. */
const LOOP_CONTROLS = new Set(['break', 'continue', 'exit', 'return']);

/** The commands of one round, or null when the line is not such a loop. */
export function readEndlessLoop(items: readonly ListItem[]): readonly ListItem[] | null {
  const [condition, ...rest] = items;
  const end = rest.pop();
  const [first, ...others] = rest;
  if (condition === undefined || first === undefined || end === undefined) {
    return null;
  }
  const isEndless = ['while true', 'while :'].includes(textOf(condition) ?? '');
  const joinedPlainly = [condition, first, end].every((item) => item.runsWhen === 'always');
  if (!isEndless || !joinedPlainly || textOf(end) !== 'done') {
    return null;
  }
  const opening = withoutDo(first);
  if (opening === null) {
    return null;
  }
  const body = [opening, ...others];
  return usesKeywords(body) || body.some(controlsLoop) ? null : body;
}

/** Commands built into the shell that do nothing at all. */
const IDLE_COMMANDS = new Set([':', 'true']);

/** True for a round that neither waits nor does anything, so the loop only keeps a CPU busy. */
export function isBusyRound(body: readonly ListItem[]): boolean {
  return body.every((item) => IDLE_COMMANDS.has(textOf(item) ?? ''));
}

/** True for the words of 'sh -c "while true; do :; done"'. */
export function isBusyLoop(words: readonly string[]): boolean {
  const [program = '', flag, line = '', ...rest] = words;
  if (!/^(\/bin\/)?(ba)?sh$/.test(program) || flag !== '-c' || rest.length > 0) {
    return false;
  }
  const parsed = parseLine(line);
  const body = parsed.kind === 'parsed' ? readEndlessLoop(parsed.items) : null;
  return body !== null && isBusyRound(body);
}

/** The words of an item with one plain command, or null. */
function textOf(item: ListItem): string | null {
  const [command, ...piped] = item.pipeline.commands;
  if (command === undefined || piped.length > 0 || command.redirections.length > 0) {
    return null;
  }
  const words = command.words.map(plainTextOf);
  return words.includes(null) ? null : words.join(' ');
}

/** "do echo tick" as "echo tick". */
function withoutDo(item: ListItem): ListItem | null {
  const [command, ...piped] = item.pipeline.commands;
  if (command === undefined || plainTextOf(command.words[0]) !== 'do') {
    return null;
  }
  const words = command.words.slice(1);
  if (words.length === 0) {
    return null;
  }
  return { ...item, pipeline: { ...item.pipeline, commands: [{ ...command, words }, ...piped] } };
}

function controlsLoop(item: ListItem): boolean {
  return item.pipeline.commands.some((command) =>
    LOOP_CONTROLS.has(plainTextOf(command.words[0]) ?? ''),
  );
}
