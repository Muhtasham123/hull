import { formatStartTime } from '../../format/ps-time';
import { planShellResult, ShellOutput } from '../shell-output';
import { busyBoxBuildOf } from './busybox-builds';
import { toolsOf } from './container-process';
import { gnuMemoryOf } from './process-memory';
import type { ProgramContext, ProgramPlan } from './programs';
import { listVisibleProcesses } from './visible-processes';
import type { VisibleProcess } from './visible-processes';
import { HOST_MEMORY_BYTES } from '../docker/container/container-options';

/*
 * "ps" inside a container, copied from docs/real-output/15-processes-and-addresses.md.
 * BusyBox lists every process whatever it is asked. GNU's ps, in Ubuntu and Debian, lists
 * only those of the same user and terminal unless an option asks for more.
 */

const BUSYBOX_HELP = `
Usage: ps [-o COL1,COL2=HEADER] [-T]

Show list of processes

	-o COL1,COL2=HEADER	Select columns for display
	-T			Show threads`;
/** The options BusyBox takes and then ignores. */
const BUSYBOX_IGNORED = /^(-[aAdefl]+|[^-].*)$/;
const HOST_MEMORY_KIB = HOST_MEMORY_BYTES / 1024;

export function planPs(words: readonly string[], context: ProgramContext): ProgramPlan {
  const typed = ['ps', ...words];
  const processes = listVisibleProcesses(context, typed);
  const lines = processes === null ? null : listLines(words, processes, context);
  if (lines === null) {
    return { kind: 'unsupported', what: `${typed.join(' ')} inside a container` };
  }
  const width = context.isTerminal ? context.terminalColumns : Number.POSITIVE_INFINITY;
  const output = new ShellOutput();
  output.out(lines.map((line) => `${line.slice(0, width)}\n`).join(''));
  const plan = planShellResult(context.machine, {
    output,
    exitCode: 0,
    title: 'List the processes',
    narration:
      'The program sees only the processes of its own container, where the main process is number 1.',
  });
  return { kind: 'ran', plan, runsForMs: 0 };
}

function listLines(
  words: readonly string[],
  processes: readonly VisibleProcess[],
  context: ProgramContext,
): string[] | null {
  return toolsOf(context.machine, context.container) === 'busybox'
    ? busyBoxLines(words, processes, context)
    : gnuLines(words, processes, context);
}

/** "-o pid,comm", the one choice of columns that was recorded. */
function asksForNames(words: readonly string[]): boolean {
  return words.length === 2 && words[0] === '-o' && words[1] === 'pid,comm';
}

function busyBoxLines(
  words: readonly string[],
  processes: readonly VisibleProcess[],
  context: ProgramContext,
): string[] | null {
  if (words.includes('--help')) {
    const versionLine = busyBoxBuildOf(context.container)?.versionLine ?? null;
    return versionLine === null ? null : [versionLine, ...BUSYBOX_HELP.split('\n')];
  }
  if (asksForNames(words)) {
    return [
      'PID   COMMAND',
      ...processes.map(({ pid, programName }) => `${padLeft(pid, 5)} ${programName}`),
    ];
  }
  if (!words.every((word) => BUSYBOX_IGNORED.test(word))) {
    return null;
  }
  return [
    'PID   USER     TIME  COMMAND',
    ...processes.map(
      ({ pid, userName, command }) => `${padLeft(pid, 5)} ${userName.padEnd(8)}  0:00 ${command}`,
    ),
  ];
}

function gnuLines(
  words: readonly string[],
  processes: readonly VisibleProcess[],
  context: ProgramContext,
): string[] | null {
  if (asksForNames(words)) {
    return [
      '    PID COMMAND',
      ...onSameTerminal(processes).map(
        ({ pid, programName }) => `${padLeft(pid, 7)} ${programName}`,
      ),
    ];
  }
  switch (words.join(' ')) {
    case '':
      return shortLines(onSameTerminal(processes));
    case '-e':
    case '-A':
      return shortLines(processes);
    case '-ef':
      return fullLines(processes, context);
    case 'ax':
      return stateLines(processes, context);
    case 'aux':
      return usageLines(processes, context);
    default:
      return null;
  }
}

function onSameTerminal(processes: readonly VisibleProcess[]): VisibleProcess[] {
  const looking = processes.find((process) => process.isLooking);
  return processes.filter(
    ({ uid, terminal }) => uid === looking?.uid && terminal === looking.terminal,
  );
}

function shortLines(processes: readonly VisibleProcess[]): string[] {
  return [
    '    PID TTY          TIME CMD',
    ...processes.map(
      ({ pid, terminal, programName }) =>
        `${padLeft(pid, 7)} ${terminal.padEnd(8)} 00:00:00 ${programName}`,
    ),
  ];
}

function fullLines(processes: readonly VisibleProcess[], context: ProgramContext): string[] {
  return [
    'UID          PID    PPID  C STIME TTY          TIME CMD',
    ...processes.map((process) => {
      const { pid, parentPid, userName, terminal, startedAtMs, command, isLooking } = process;
      const ids = `${userName.padEnd(8)} ${padLeft(pid, 7)} ${padLeft(parentPid, 7)}`;
      // A program that has only just started was busy for all of its short life.
      const cpu = isLooking ? '99' : ' 0';
      const start = formatStartTime(startedAtMs, context.nowMs);
      return `${ids} ${cpu} ${start} ${terminal.padEnd(8)} 00:00:00 ${command}`;
    }),
  ];
}

function stateLines(processes: readonly VisibleProcess[], context: ProgramContext): string[] {
  return [
    '    PID TTY      STAT   TIME COMMAND',
    ...processes.map((process) => {
      const { pid, terminal, command } = process;
      const state = describeState(process, context).padEnd(4);
      return `${padLeft(pid, 7)} ${terminal.padEnd(8)} ${state}   0:00 ${command}`;
    }),
  ];
}

function usageLines(processes: readonly VisibleProcess[], context: ProgramContext): string[] {
  return [
    'USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND',
    ...processes.map((process) => {
      const { pid, userName, terminal, command, startedAtMs, isLooking } = process;
      const { reservedKib, inUseKib } = gnuMemoryOf(context.container, process);
      const cpu = isLooking ? ' 100' : ' 0.0';
      // ps cuts the share off after one digit.
      const share = (Math.floor((inUseKib / HOST_MEMORY_KIB) * 1000) / 10).toFixed(1);
      return [
        userName.padEnd(8),
        padLeft(pid, 7),
        cpu,
        padLeft(share, 4),
        padLeft(reservedKib, 6),
        padLeft(inUseKib, 5),
        terminal.padEnd(8),
        describeState(process, context).padEnd(4),
        formatStartTime(startedAtMs, context.nowMs),
        '  0:00',
        command,
      ].join(' ');
    }),
  ];
}

/**
 * R runs and S sleeps. Then s for the first process of a session, l for several threads,
 * and + for one that has the terminal, which a prompt gives to the command it started.
 */
function describeState(process: VisibleProcess, context: ProgramContext): string {
  const leads = process.parentPid === 0 || process.command.startsWith('postgres: ');
  const isWaitingPrompt =
    context.shell?.runsLine === false && process.pid === context.process.parentPid;
  return [
    process.isLooking ? 'R' : 'S',
    leads ? 's' : '',
    gnuMemoryOf(context.container, process).hasThreads ? 'l' : '',
    process.terminal !== '?' && !isWaitingPrompt ? '+' : '',
  ].join('');
}

function padLeft(value: number | string, width: number): string {
  return String(value).padStart(width);
}
