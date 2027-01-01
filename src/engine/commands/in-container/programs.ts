import { catalogueNameOf } from '../../catalogue/catalogue';
import { nextProcessId } from '../../behaviours/processes';
import { containerLacks, isInImage } from '../../behaviours/program-presence';
import { PlanBuilder } from '../../plan/plan-builder';
import { isAssignment, splitAssignment } from '../../shell/assignment';
import { expandWords, expandWordToText } from '../../shell/expansion';
import type { ExpansionContext } from '../../shell/expansion';
import { usesKeywords } from '../../shell/keywords';
import { parseLine } from '../../shell/parser';
import type { ListItem } from '../../shell/parser';
import type { Word } from '../../shell/tokenizer';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { MachineEvent } from '../../types/events';
import type { Container, Machine } from '../../types/machine';
import type { CommandPlan, OutputLine } from '../../types/plan';
import { catCommand } from '../host/cat';
import { cdCommand } from '../host/cd';
import { cpCommand } from '../host/cp';
import { echoCommand } from '../host/echo';
import { exportCommand } from '../host/export';
import { hostnameCommand } from '../host/hostname';
import { lsCommand } from '../host/ls';
import { mkdirCommand } from '../host/mkdir';
import { mvCommand } from '../host/mv';
import { pwdCommand } from '../host/pwd';
import { rmCommand } from '../host/rm';
import { touchCommand } from '../host/touch';
import { ALPINE_UNAME, DEBIAN_UNAME, planUname, UBUNTU_UNAME } from '../host/uname';
import type { UnameStyle } from '../host/uname';
import { whoamiCommand } from '../host/whoami';
import { applyEvents } from '../../state/apply-event';
import type { StartedProgram } from '../../types/machine';
import { unsupportedPartOf } from '../docker/errors';
import { readEndlessLoop } from './endless-loop';
import { notFoundMessage } from '../shell-message';
import { planShellResult, ShellOutput } from '../shell-output';
import { grepCommand } from '../text-filters/grep';
import { headCommand } from '../text-filters/head';
import { sortCommand } from '../text-filters/sort';
import { tailCommand } from '../text-filters/tail';
import { uniqCommand } from '../text-filters/uniq';
import { wcCommand } from '../text-filters/wc';
import { toolsOf } from './container-process';
import { planIp } from './ip';
import { planApk } from './apk';
import { planAptGet } from './apt-get';
import { planContainerCurl } from './container-curl';
import { busyBoxBuildOf } from './busybox-builds';
import { planNslookup, planPing, planWget } from './network-programs';
import { planPs } from './ps';
import { planPsql, planRedisCli } from './service-clients';
import { canSetVariable, environmentOf, KEPT_BY_SHELL, shellKindOf } from './shell-environment';
import type { ContainerShell } from './shell-environment';
import { planTopProgram } from './top';

/*
 * Programs a container runs, as its main process ("docker run alpine echo hi") or
 * through "docker exec". Texts come from docs/real-output/08-containers.md.
 */

export type ProgramPlan =
  /** The plan's exit code is the program's. runsForMs is null when it never ends by itself. */
  | {
      kind: 'ran';
      plan: CommandPlan;
      runsForMs: number | null;
      waitingShell?: WaitingShell;
      /** Set for an endless loop. The plan is then one round of it, which takes this long. */
      roundMs?: number;
    }
  | { kind: 'not-found'; program: string }
  | { kind: 'unsupported'; what: string };

/** "sh -c '...'": the shell waits for the commands of the steps before "untilStep". */
export interface WaitingShell {
  shell: 'sh' | 'bash';
  untilStep: number;
}

/** The program's place among the processes of its container. */
export interface ProgramProcess {
  pid: number;
  /** 0 for the main process and for "docker exec". */
  parentPid: number;
  /** "pts/0", or "?" without a terminal. */
  terminal: string;
  /** True when the student can look at the container while the program runs. */
  isRemembered: boolean;
  /** Processes next to it that the machine does not know: its shell, or the rest of its pipe. */
  listBeside: () => readonly NeighbourProcess[];
}

export interface NeighbourProcess {
  pid: number;
  parentPid: number;
  command: string;
}

export interface ProgramContext {
  machine: Machine;
  container: Container;
  nowMs: number;
  isTerminal: boolean;
  terminalColumns: number;
  /** "docker exec -u", or the container's own user. */
  user: string;
  /** "docker exec -w", or the container's own working directory. */
  workingDir: string;
  /** "docker exec -e", added to the container's variables. */
  extraEnv: Record<string, string>;
  /** Text piped in from the command on the left. Null when the program reads the keyboard. */
  stdin?: string | null;
  /** The shell that starts the program. Missing when Docker starts it. */
  shell?: ContainerShell;
  process: ProgramProcess;
}

const SHARED_PROGRAMS: readonly ShellCommand[] = [
  catCommand,
  cpCommand,
  echoCommand,
  grepCommand,
  headCommand,
  hostnameCommand,
  lsCommand,
  mkdirCommand,
  mvCommand,
  pwdCommand,
  rmCommand,
  sortCommand,
  tailCommand,
  touchCommand,
  uniqCommand,
  wcCommand,
  whoamiCommand,
];

/** The output of "id", copied for each user and kind of image that was recorded. */
const ID_OUTPUTS: Readonly<Record<string, string>> = {
  'busybox root':
    'uid=0(root) gid=0(root) groups=0(root),0(root),1(bin),2(daemon),3(sys),4(adm),6(disk),10(wheel),11(floppy),20(dialout),26(tape),27(video)',
  'busybox nobody': 'uid=65534(nobody) gid=65534(nobody) groups=65534(nobody)',
  'gnu root': 'uid=0(root) gid=0(root) groups=0(root)',
};

/** The programs a shell in the container can run, for Tab completion. */
export function listProgramNames(machine: Machine, container: Container): string[] {
  const names = [
    ...SHARED_PROGRAMS.map((command) => command.name),
    'env',
    'false',
    'id',
    'sh',
    'sleep',
    'true',
    'uname',
  ];
  if (toolsOf(machine, container) === 'gnu') {
    names.push('bash');
  }
  return names;
}

/** "sh" or "/bin/bash" with nothing after it: a shell that waits for typed commands. */
export function isInteractiveShell(words: readonly string[]): boolean {
  const program = words[0]?.split('/').pop();
  return words.length === 1 && (program === 'sh' || program === 'bash');
}

export function planProgram(words: readonly string[], context: ProgramContext): ProgramPlan {
  const [program = '', ...argumentsAfter] = words;
  const shellContext = createShellContext(context);
  const name = program.split('/').pop() ?? program;
  const shared = SHARED_PROGRAMS.find((command) => command.name === name);
  if (shared !== undefined) {
    return planShared(shared, argumentsAfter, shellContext);
  }
  switch (name) {
    case 'env':
      return planEnv(argumentsAfter, shellContext, context.shell?.kind === 'bash');
    case 'id':
      return planId(argumentsAfter, shellContext);
    case 'sleep':
      return planSleep(argumentsAfter, shellContext);
    case 'true':
      return ranWith(shellContext, new ShellOutput(), 0);
    case 'false':
      return ranWith(shellContext, new ShellOutput(), 1);
    case 'sh':
    case 'bash':
      return planShellIfPresent(name, argumentsAfter, context);
    default:
      return planOther(name, argumentsAfter, context);
  }
}

function planShared(
  command: ShellCommand,
  words: readonly string[],
  context: ShellCommandContext,
): ProgramPlan {
  if (command.name === 'tail' && words.join(' ') === '-f /dev/null') {
    return planEndlessTail(context);
  }
  return ranOrUnsupported(command.plan(words, context));
}

function ranOrUnsupported(plan: CommandPlan): ProgramPlan {
  const unsupported = unsupportedPartOf(plan);
  return unsupported === null
    ? { kind: 'ran', plan, runsForMs: 0 }
    : { kind: 'unsupported', what: unsupported };
}

function unameStyleOf(container: Container): UnameStyle {
  const build = busyBoxBuildOf(container);
  if (build !== null) {
    return build.isPlainBusyBox ? DEBIAN_UNAME : ALPINE_UNAME;
  }
  return catalogueNameOf(container).startsWith('ubuntu:') ? UBUNTU_UNAME : DEBIAN_UNAME;
}

/** "tail -f /dev/null" waits for lines that never come: a way to keep a container running. */
function planEndlessTail(context: ShellCommandContext): ProgramPlan {
  const builder = new PlanBuilder(context.machine);
  builder.addStep({ title: 'Wait for new lines' });
  return { kind: 'ran', plan: builder.succeed(), runsForMs: null };
}

/** Commands that change the shell itself. */
const SHELL_CHANGES: readonly ShellCommand[] = [cdCommand, exportCommand];

/** Commands that are part of the shell, so they run without a process of their own. */
const SHELL_BUILTINS = new Set(['cd', 'echo', 'exit', 'export', 'false', 'pwd', 'true']);

export function isShellBuiltin(name: string): boolean {
  return SHELL_BUILTINS.has(name);
}

export interface NewProcess extends Omit<ProgramProcess, 'pid' | 'listBeside'> {
  listBeside?: (pid: number) => readonly NeighbourProcess[];
  /** Process IDs that Docker itself takes after the program's. */
  idsUsedAfterwards?: number;
}

/** Plans a program that gets the next process ID of its container. */
export function planAsNewProcess(
  words: readonly string[],
  context: Omit<ProgramContext, 'process'>,
  options: NewProcess,
): ProgramPlan {
  const container = context.machine.containers[context.container.id] ?? context.container;
  const image = context.machine.images[container.imageId];
  if (image === undefined) {
    throw new Error(`Container ${container.name} has no image.`);
  }
  const { parentPid, terminal, isRemembered, listBeside } = options;
  const pid = nextProcessId(context.machine, container, image, context.nowMs);
  const lastPid = pid + (options.idsUsedAfterwards ?? 0);
  const started = {
    type: 'container.programs-started' as const,
    containerId: container.id,
    lastPid,
  };
  const machine = applyEvents(context.machine, [{ ...started, programs: [] }]);
  const process = {
    pid,
    parentPid,
    terminal,
    isRemembered,
    listBeside: () => listBeside?.(pid) ?? [],
  };
  const result = planProgram(words, { ...context, machine, process });
  return startWith({ ...started, programs: [] }, result, words, { ...context, process });
}

/** Puts the event that the program started in front of all it does. */
function startWith(
  event: Extract<MachineEvent, { type: 'container.programs-started' }>,
  result: ProgramPlan,
  words: readonly string[],
  context: ProgramContext,
): ProgramPlan {
  if (result.kind !== 'ran') {
    return result;
  }
  const started: StartedProgram = {
    pid: context.process.pid,
    parentPid: context.process.parentPid,
    user: context.user,
    command: words.join(' '),
    terminal: context.process.terminal,
    startsAtMs: context.nowMs,
    endsAtMs: result.runsForMs === null ? null : context.nowMs + result.runsForMs,
  };
  const isSeen = context.process.isRemembered && result.runsForMs !== 0;
  const events = [{ ...event, programs: isSeen ? [started] : [] }];
  const [first, ...others] = result.plan.steps;
  if (first === undefined) {
    return result;
  }
  const steps = [{ ...first, events: [...events, ...first.events] }, ...others];
  return { ...result, plan: { ...result.plan, steps } };
}

/** Programs that answer only in images that have them. */
const IMAGE_PROGRAMS: Readonly<
  Record<string, (words: readonly string[], context: ProgramContext) => ProgramPlan>
> = {
  apk: planApk,
  'apt-get': planAptGet,
  curl: planContainerCurl,
  ip: planIp,
  nslookup: planNslookup,
  ping: planPing,
  ps: planPs,
  psql: planPsql,
  'redis-cli': planRedisCli,
  top: planTopProgram,
  uname: (words, context) =>
    ranOrUnsupported(
      planUname(words, createShellContext(context), unameStyleOf(context.container)),
    ),
  wget: planWget,
};

// bash is missing from BusyBox images, even when it is only asked to run one command.
function planShellIfPresent(
  name: 'sh' | 'bash',
  argumentsAfter: readonly string[],
  context: ProgramContext,
): ProgramPlan {
  if (isMissingFromImage(name, context)) {
    return { kind: 'not-found', program: name };
  }
  return planShell(name, argumentsAfter, context);
}

function planOther(
  name: string,
  argumentsAfter: readonly string[],
  context: ProgramContext,
): ProgramPlan {
  if (isMissingFromImage(name, context)) {
    return { kind: 'not-found', program: name };
  }
  const planImageProgram = IMAGE_PROGRAMS[name];
  if (planImageProgram !== undefined) {
    return planImageProgram(argumentsAfter, context);
  }
  // Real programs that the simulator does not run say so, instead of claiming to be missing.
  if (isInImage(context.container, name)) {
    return { kind: 'unsupported', what: `${name} inside a container` };
  }
  return { kind: 'not-found', program: name };
}

/** What each image lacks, as recorded, until it is installed; bash is missing from any other BusyBox image. */
function isMissingFromImage(name: string, context: ProgramContext): boolean {
  const lacks = containerLacks(context.container, name);
  if (lacks !== null) {
    return lacks;
  }
  return name === 'bash' && toolsOf(context.machine, context.container) === 'busybox';
}

export function createShellContext(context: ProgramContext): ShellCommandContext {
  const { container, machine } = context;
  const tools = toolsOf(machine, container);
  const directory = context.workingDir === '' ? '/' : context.workingDir;
  const shell = context.shell ?? null;
  const env = environmentOf({
    ...context,
    hasTerminal: context.process.terminal !== '?',
    directory,
    shell,
  });
  return {
    machine,
    nowMs: context.nowMs,
    stdin: context.stdin ?? null,
    files: { kind: 'container', containerId: container.id },
    tools,
    shellKind: shell?.kind ?? shellKindOf('sh', tools),
    runsShellLine: shell?.runsLine ?? false,
    currentDirectory: directory,
    homeDirectory: env['HOME'] ?? '/root',
    user: context.user === '' ? 'root' : context.user,
    hostname: container.hostname,
    env,
    shellVariables: shell?.unexported ?? {},
    canSet: (name, value) => canSetVariable(name, value, env['PATH'] ?? ''),
    terminalColumns: context.terminalColumns,
    isTerminal: context.isTerminal,
    history: [],
    planWords: (words, _stdin, nextMachine) => {
      const container = nextMachine.containers[context.container.id] ?? context.container;
      const result = planProgram(words, { ...context, machine: nextMachine, container });
      return result.kind === 'ran' ? result.plan : new PlanBuilder(nextMachine).fail('', 127);
    },
  };
}

function ranWith(context: ShellCommandContext, output: ShellOutput, exitCode: number) {
  const plan = planShellResult(context.machine, { output, exitCode, title: 'Run' });
  return { kind: 'ran' as const, plan, runsForMs: 0 };
}

/** The variables come in the order Docker or the shell made them. bash adds "_" itself. */
function planEnv(
  words: readonly string[],
  context: ShellCommandContext,
  isFromBash: boolean,
): ProgramPlan {
  if (words.length > 0) {
    return { kind: 'unsupported', what: ['env', ...words].join(' ') };
  }
  const output = new ShellOutput();
  const lines = Object.entries(context.env).map(([name, value]) => `${name}=${value}`);
  if (isFromBash) {
    lines.push('_=/usr/bin/env');
  }
  output.out(`${lines.join('\n')}\n`);
  return ranWith(context, output, 0);
}

function planId(words: readonly string[], shellContext: ShellCommandContext): ProgramPlan {
  const text = ID_OUTPUTS[`${shellContext.tools} ${shellContext.user}`];
  if (words.length > 0 || text === undefined) {
    return { kind: 'unsupported', what: ['id', ...words].join(' ') };
  }
  const output = new ShellOutput();
  output.out(`${text}\n`);
  return ranWith(shellContext, output, 0);
}

function planSleep(words: readonly string[], context: ShellCommandContext): ProgramPlan {
  const [duration] = words;
  if (words.length !== 1 || duration === undefined || !/^\d+$/.test(duration)) {
    return { kind: 'unsupported', what: ['sleep', ...words].join(' ') };
  }
  const runsForMs = Number(duration) * 1000;
  const builder = new PlanBuilder(context.machine);
  builder.addStep({ title: 'Sleep', durationMs: runsForMs });
  return { kind: 'ran', plan: builder.succeed(), runsForMs };
}

/**
 * "sh -c '...'" runs a short line of commands joined by &&, || and ;. Pipes and
 * redirection inside it come with the full shell in planLine.
 */
function planShell(
  name: 'sh' | 'bash',
  words: readonly string[],
  context: ProgramContext,
): ProgramPlan {
  const [flag, line, ...rest] = words;
  if (words.length === 0) {
    // With no terminal attached, the shell reads an empty input and ends at once.
    return ranWith(createShellContext(context), new ShellOutput(), 0);
  }
  if (flag !== '-c' || line === undefined || rest.length > 0) {
    return { kind: 'unsupported', what: [name, ...words].join(' ') };
  }
  return runShellLine(name, line, context);
}

interface ShellRun {
  builder: PlanBuilder;
  exitCode: number;
  runsForMs: number | null;
  stepCount: number;
  /** The step where the last command of the line starts. */
  lastCommandStep: number;
  /** The whole line, as "ps" shows the shell that runs it. */
  shellCommand: string;
  /** What "cd", "export" and "NAME=value" change for the rest of the line. */
  directory: string;
  exported: Record<string, string>;
  shell: ContainerShell;
}

function runShellLine(name: 'sh' | 'bash', line: string, context: ProgramContext): ProgramPlan {
  const parsed = parseLine(line);
  if (parsed.kind !== 'parsed') {
    return { kind: 'unsupported', what: `${name} -c '${line}'` };
  }
  const loopBody = readEndlessLoop(parsed.items);
  if (loopBody === null && usesKeywords(parsed.items)) {
    return { kind: 'unsupported', what: `${name} -c '${line}'` };
  }
  const run: ShellRun = {
    builder: new PlanBuilder(context.machine),
    exitCode: 0,
    runsForMs: 0,
    stepCount: 0,
    lastCommandStep: Number.POSITIVE_INFINITY,
    shellCommand: `${name} -c ${line}`,
    directory: context.workingDir === '' ? '/' : context.workingDir,
    exported: exportedToShell(context),
    shell: createLineShell(name, context),
  };
  if (loopBody !== null) {
    return (
      runLoopRound(name, loopBody, context, run) ?? {
        kind: 'unsupported',
        what: `${name} -c '${line}'`,
      }
    );
  }
  for (const item of parsed.items) {
    if (!shouldRun(item.runsWhen, run.exitCode)) {
      continue;
    }
    const next = runItem(name, item, context, run, item === parsed.items.at(-1));
    if (next === 'unsupported') {
      return { kind: 'unsupported', what: `${name} -c '${line}'` };
    }
    if (next === 'end') {
      break;
    }
  }
  return finishShell(name, run, run.exitCode, context);
}

/**
 * One round of an endless loop, or null for a loop that the simulator cannot repeat: one that
 * is not the main process, one that never waits, and one whose rounds are not all the same.
 */
function runLoopRound(
  name: 'sh' | 'bash',
  body: readonly ListItem[],
  context: ProgramContext,
  run: ShellRun,
): ProgramPlan | null {
  if (context.process.pid !== 1 || context.shell !== undefined) {
    return null;
  }
  const { directory, exported, shell } = run;
  for (const item of body) {
    if (
      shouldRun(item.runsWhen, run.exitCode) &&
      runItem(name, item, context, run, false) !== 'go-on'
    ) {
      return null;
    }
  }
  const changesShell =
    run.directory !== directory || run.exported !== exported || run.shell !== shell;
  if (changesShell || run.runsForMs === null || run.runsForMs === 0) {
    return null;
  }
  return {
    kind: 'ran',
    plan: run.builder.succeed(),
    runsForMs: null,
    waitingShell: { shell: name, untilStep: Number.POSITIVE_INFINITY },
    roundMs: run.runsForMs,
  };
}

/** The words of a single command, or null for a pipe and for anything with a redirection. */
function plainWordsOf(item: ListItem): readonly Word[] | null {
  const [command, ...piped] = item.pipeline.commands;
  return command === undefined || piped.length > 0 || command.redirections.length > 0
    ? null
    : command.words;
}

/** "$(date)", which would run a command inside the command. */
function hasSubstitution(word: Word): boolean {
  return word.parts.some((part) => part.kind === 'substitution');
}

/** Runs one part of the line, and says whether the line goes on after it. */
function runItem(
  name: 'sh' | 'bash',
  item: ListItem,
  context: ProgramContext,
  run: ShellRun,
  isLast: boolean,
): 'go-on' | 'end' | 'unsupported' {
  const typedWords = plainWordsOf(item);
  const [firstWord] = typedWords ?? [];
  if (typedWords === null || firstWord === undefined || typedWords.some(hasSubstitution)) {
    return 'unsupported';
  }
  const expansion = shellExpansion(context, run);
  if (isAssignment(firstWord)) {
    return runAssignments(typedWords, expansion, context, run) ? 'go-on' : 'unsupported';
  }
  const words = expandWords(typedWords, expansion);
  if (words[0] === 'exit') {
    run.exitCode = Number(words[1] ?? run.exitCode);
    return 'end';
  }
  if (isLast) {
    run.lastCommandStep = run.stepCount;
  }
  if (runOneCommand(name, words, context, run, isLast) !== null) {
    return 'unsupported';
  }
  return givesUpAfter(words, run) ? 'end' : 'go-on';
}

/** ash and dash end the whole line after a failed "export". */
function givesUpAfter(words: readonly string[], run: ShellRun): boolean {
  return words[0] === 'export' && run.exitCode !== 0 && run.shell.kind !== 'bash';
}

function shouldRun(
  runsWhen: 'always' | 'previous-succeeded' | 'previous-failed',
  exitCode: number,
) {
  if (runsWhen === 'always') {
    return true;
  }
  return runsWhen === 'previous-succeeded' ? exitCode === 0 : exitCode !== 0;
}

/** A shell inside another shell gets the variables that one exports. */
function exportedToShell(context: ProgramContext): Record<string, string> {
  if (context.shell === undefined) {
    return context.extraEnv;
  }
  const { env } = createShellContext(context);
  return Object.fromEntries(Object.entries(env).filter(([name]) => !KEPT_BY_SHELL.has(name)));
}

/** The shell of "sh -c '...'". bash and ash count one more shell; dash leaves the count alone. */
function createLineShell(name: 'sh' | 'bash', context: ProgramContext): ContainerShell {
  const kind = shellKindOf(name, toolsOf(context.machine, context.container));
  const outerLevel = context.shell?.level ?? null;
  return {
    kind,
    runsLine: true,
    level: kind === 'dash' ? outerLevel : (outerLevel ?? 0) + 1,
    unexported: {},
    previousDirectory: context.shell?.previousDirectory ?? null,
  };
}

/** "X=1 Y=2". False when a command follows, or when a variable cannot be set. */
function runAssignments(
  words: readonly Word[],
  expansion: ExpansionContext,
  context: ProgramContext,
  run: ShellRun,
): boolean {
  if (!words.every(isAssignment)) {
    return false;
  }
  for (const word of words) {
    const { name, value } = splitAssignment(expandWordToText(word, expansion));
    const { env, canSet } = createShellContext(inLine(context, run));
    if (!canSet(name, value)) {
      return false;
    }
    if (name in env) {
      run.exported = { ...run.exported, [name]: value };
    } else {
      run.shell = { ...run.shell, unexported: { ...run.shell.unexported, [name]: value } };
    }
  }
  run.exitCode = 0;
  return true;
}

/** The context of the next command of the line, after what the earlier ones changed. */
function inLine(context: ProgramContext, run: ShellRun): ProgramContext {
  const { machine } = run.builder;
  return {
    ...context,
    machine,
    // An earlier command of the line may have changed the container.
    container: machine.containers[context.container.id] ?? context.container,
    nowMs: context.nowMs + (run.runsForMs ?? 0),
    workingDir: run.directory,
    extraEnv: run.exported,
    shell: run.shell,
  };
}

/** "cd" and "export" change this shell only, so their events are not for the machine. */
function planShellChange(
  command: ShellCommand,
  words: readonly string[],
  context: ProgramContext,
  run: ShellRun,
): ProgramPlan {
  const plan = command.plan(words, createShellContext(context));
  const unsupported = unsupportedPartOf(plan);
  if (unsupported !== null) {
    return { kind: 'unsupported', what: unsupported };
  }
  for (const event of plan.steps.flatMap((step) => step.events)) {
    if (event.type === 'session.directory-changed') {
      run.shell = { ...run.shell, previousDirectory: run.directory };
      run.directory = event.path;
    } else if (event.type === 'session.variable-set') {
      run.exported = { ...run.exported, [event.name]: event.value };
    }
  }
  const steps = plan.steps.map((step) => ({ ...step, events: [] }));
  return { kind: 'ran', plan: { ...plan, steps }, runsForMs: 0 };
}

function shellExpansion(context: ProgramContext, run: ShellRun): ExpansionContext {
  const env = environmentOf({
    ...context,
    hasTerminal: context.process.terminal !== '?',
    directory: run.directory,
    extraEnv: run.exported,
    shell: run.shell,
  });
  return {
    readVariable: (variable: string) =>
      variable === '?' ? String(run.exitCode) : (env[variable] ?? run.shell.unexported[variable]),
    homeDirectory: env['HOME'] ?? '/root',
    substitute: () => '',
  };
}

/**
 * The last command of a line runs in the shell's own process, except in dash. Any other
 * gets the next process ID, while the shell waits for it.
 */
function planShellCommand(
  shell: string,
  words: readonly string[],
  context: ProgramContext,
  run: ShellRun,
  isLast: boolean,
): ProgramPlan {
  const { process } = context;
  const { machine } = run.builder;
  const commandContext = inLine(context, run);
  const shellChange = SHELL_CHANGES.find((command) => command.name === words[0]);
  if (shellChange !== undefined) {
    return planShellChange(shellChange, words.slice(1), commandContext, run);
  }
  if (isShellBuiltin(words[0] ?? '')) {
    return planProgram(words, commandContext);
  }
  if (isLast && !isDash(shell, context)) {
    const result = planProgram(words, { ...commandContext, shell: shellOfLastProgram(run) });
    const lastPid = machine.containers[context.container.id]?.programs.lastPid ?? process.pid;
    const started = {
      type: 'container.programs-started' as const,
      containerId: context.container.id,
      lastPid,
      programs: [],
    };
    return startWith(started, result, words, commandContext);
  }
  const waitingShell = {
    pid: process.pid,
    parentPid: process.parentPid,
    command: run.shellCommand,
  };
  return planAsNewProcess(words, commandContext, {
    parentPid: process.pid,
    terminal: process.terminal,
    isRemembered: process.isRemembered,
    listBeside: () => [...process.listBeside(), waitingShell],
  });
}

/** bash turns into its last program, so that one counts a shell less. */
function shellOfLastProgram({ shell }: ShellRun): ContainerShell {
  return shell.kind === 'bash' ? { ...shell, level: (shell.level ?? 1) - 1 } : shell;
}

/** dash is the sh of Debian and Ubuntu. */
function isDash(shell: string, context: ProgramContext): boolean {
  return shell === 'sh' && toolsOf(context.machine, context.container) === 'gnu';
}

/** Runs one command of the line. Returns a reason when the simulator cannot. */
function runOneCommand(
  name: string,
  words: readonly string[],
  context: ProgramContext,
  run: ShellRun,
  isLast: boolean,
): string | null {
  const result = planShellCommand(name, words, context, run, isLast);
  if (result.kind === 'unsupported') {
    return result.what;
  }
  if (result.kind === 'not-found') {
    const message = notFoundMessage(
      { shellKind: run.shell.kind, runsShellLine: true },
      words[0] ?? '',
    );
    if (message === null) {
      return words.join(' ');
    }
    const notFound = errorLine(message);
    run.exitCode = 127;
    run.builder.addStep({ title: 'Not found', output: [notFound] });
    run.stepCount += 1;
    return null;
  }
  for (const step of result.plan.steps) {
    run.builder.addStep(step);
    run.stepCount += 1;
  }
  run.exitCode = result.plan.exitCode;
  run.runsForMs =
    result.runsForMs === null || run.runsForMs === null ? null : run.runsForMs + result.runsForMs;
  return null;
}

/**
 * bash and BusyBox sh become the last command of the line instead of waiting for it.
 * dash, the sh of Debian and Ubuntu, waits for that one too.
 */
function finishShell(
  shell: 'sh' | 'bash',
  run: ShellRun,
  exitCode: number,
  context: ProgramContext,
): ProgramPlan {
  return {
    kind: 'ran',
    plan: { ...run.builder.succeed(), exitCode },
    runsForMs: run.runsForMs,
    waitingShell: {
      shell,
      untilStep: isDash(shell, context) ? Number.POSITIVE_INFINITY : run.lastCommandStep,
    },
  };
}

function errorLine(text: string): OutputLine {
  return { stream: 'stderr', text, tone: 'error', replaceKey: null, hasNewline: true };
}
