import { PlanBuilder } from '../../plan/plan-builder';
import type { Machine } from '../../types/machine';
import type { OutputLine, TopView } from '../../types/plan';
import { requireContainer } from '../docker/container/container-lifecycle';
import { createFrame } from '../live-frame';
import { planShellResult, ShellOutput } from '../shell-output';
import { toolsOf } from './container-process';
import type { ProgramContext, ProgramPlan } from './programs';
import { topScreen } from './top-screen';
import { listVisibleProcesses } from './visible-processes';

/*
 * "top" inside a container. With "-n 1" it prints one screen and ends, as in
 * docs/real-output/15-processes-and-addresses.md. Watched in a terminal it draws again and
 * again until "q" or Ctrl+C, as in 19-live-screens.md.
 */

const TITLE = 'Show the busiest processes';
const NARRATION =
  "The list holds only the container's own processes, but the memory and the load are those of the whole computer.";
/** How long the recorded screens stood before the next one came. */
const BUSYBOX_INTERVAL_MS = 5000;
const GNU_INTERVAL_MS = 3000;
const REVERSE_VIDEO = '\u001b[7m';
const NORMAL_VIDEO = '\u001b[m';

interface TopOptions {
  /** "-b" prints plain lines, also where there is no terminal. */
  isBatch: boolean;
  /** "-n": how many screens before it ends. Null goes on until "q" or Ctrl+C. */
  screenCount: number | null;
}

export function planTopProgram(words: readonly string[], context: ProgramContext): ProgramPlan {
  const typed = ['top', ...words];
  const options = readOptions(words);
  const isGnu = toolsOf(context.machine, context.container) === 'gnu';
  const processes = listVisibleProcesses(context, typed);
  const hasTerminal = context.process.terminal !== '?';
  if (isGnu && options?.isBatch === false && !hasTerminal) {
    return ran(context, [], 1);
  }
  if (options === null || processes === null) {
    return unsupported(typed);
  }
  if (options.screenCount === 1) {
    return ran(context, topScreen(processes, context, 0), 0);
  }
  return options.screenCount === null && !options.isBatch && canBeWatched(context)
    ? startWatching(context)
    : unsupported(typed);
}

function unsupported(typed: readonly string[]): ProgramPlan {
  return { kind: 'unsupported', what: `${typed.join(' ')} that keeps running` };
}

/**
 * The student sees the screen and has the keyboard, so "q" can end it. As the main process,
 * or inside "sh -c", ending it would do more than bring the prompt back.
 */
function canBeWatched({ isTerminal, stdin, process, shell }: ProgramContext): boolean {
  const hasKeyboard = stdin === null || stdin === undefined;
  return isTerminal && hasKeyboard && process.pid !== 1 && shell?.runsLine !== true;
}

function startWatching(context: ProgramContext): ProgramPlan {
  const { process, container, user, nowMs } = context;
  const view: TopView = {
    kind: 'live-view',
    program: 'top',
    containerId: container.id,
    user,
    pid: process.pid,
    parentPid: process.parentPid,
    terminal: process.terminal,
    frameCount: 0,
    nextFrameAtMs: nowMs,
  };
  const first = drawTopFrame(view, context);
  const builder = new PlanBuilder(context.machine);
  builder.addStep({ title: TITLE, narration: NARRATION, output: first.output });
  return { kind: 'ran', plan: builder.succeed(first.view), runsForMs: 0 };
}

/** The next screen, and when the one after it is due. */
export function drawTopFrame(
  view: TopView,
  input: { machine: Machine; nowMs: number; terminalColumns: number },
): { output: OutputLine[]; view: TopView } {
  const { machine, nowMs, terminalColumns } = input;
  const container = requireContainer(machine, view.containerId);
  const { pid, parentPid, terminal, user } = view;
  const process = { pid, parentPid, terminal, isRemembered: false, listBeside: () => [] };
  const context = { machine, container, nowMs, user, process };
  const rows = topScreen(listVisibleProcesses(context, ['top']) ?? [], context, view.frameCount);
  const isGnu = toolsOf(machine, container) === 'gnu';
  const intervalMs = isGnu ? GNU_INTERVAL_MS : BUSYBOX_INTERVAL_MS;
  return {
    output: [createFrame(rows.map((row) => fitRow(row, terminalColumns, isGnu)))],
    view: { ...view, frameCount: view.frameCount + 1, nextFrameAtMs: nowMs + intervalMs },
  };
}

/** Rows end at the edge of the terminal, and the headings stand out. */
function fitRow(row: string, columns: number, isGnu: boolean): string {
  const text = row.slice(0, columns);
  if (!/^ *PID /.test(text)) {
    return text;
  }
  return `${REVERSE_VIDEO}${isGnu ? text.padEnd(columns) : text}${NORMAL_VIDEO}`;
}

/** "-b", "-n 1" and their short forms "-n1" and "-bn1". Null for anything else. */
function readOptions(words: readonly string[]): TopOptions | null {
  const typed = words.join(' ');
  const match = /^(-b)? ?(?:-?(b)?n ?(\d+))? ?(-b)?$/.exec(typed);
  if (match === null) {
    return null;
  }
  const isBatch = [match[1], match[2], match[4]].some((flag) => flag !== undefined);
  return { isBatch, screenCount: match[3] === undefined ? null : Number(match[3]) };
}

function ran(context: ProgramContext, lines: readonly string[], exitCode: number): ProgramPlan {
  const output = new ShellOutput();
  output.out(lines.map((line) => `${line}\n`).join(''));
  const plan = planShellResult(context.machine, {
    output,
    exitCode,
    title: TITLE,
    narration: NARRATION,
  });
  return { kind: 'ran', plan, runsForMs: 0 };
}
