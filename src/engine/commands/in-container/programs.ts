import { findImageOf } from '../../state/selectors';
import { catalogueNameOf } from '../../catalogue/catalogue';
import { nextProcessId } from '../../behaviours/processes';
import { containerLacks, isInImage } from '../../behaviours/program-presence';
import { findCompiledProgram } from '../../behaviours/compiled-program';
import { needEngineData } from '../../data/engine-data';
import { PlanBuilder } from '../../plan/plan-builder';
import type { StepInput } from '../../plan/plan-builder';
import { isAssignment, splitAssignment } from '../../shell/assignment';
import { expandWords, expandWordToText } from '../../shell/expansion';
import type { ExpansionContext } from '../../shell/expansion';
import { usesKeywords } from '../../shell/keywords';
import { parseLine } from '../../shell/parser';
import { fileDestinations, routeOutput, sortOutput } from '../../shell/output-routing';
import type { FileDestination, Routing } from '../../shell/output-routing';
import type { ListItem, SimpleCommand } from '../../shell/parser';
import { writeRedirectedFile } from '../../shell/redirected-file';
import type { Word } from '../../shell/tokenizer';
import { findUser, groupsOf } from '../../behaviours/users';
import type { Group, User } from '../../behaviours/users';
import type { ShellCommand, ShellCommandContext, ToolSet } from '../../types/command';
import type { MachineEvent } from '../../types/events';
import type { Container, Machine } from '../../types/machine';
import type { CommandPlan, OutputLine } from '../../types/plan';
import { catCommand } from '../host/cat';
import { cdCommand } from '../host/cd';
import { cpCommand } from '../host/cp';
import { dateCommand } from '../host/date';
import { echoCommand } from '../host/echo';
import { planPrintValues } from '../host/env';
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
import { isBusyRound, readEndlessLoop } from './endless-loop';
import { notFoundMessage } from '../shell-message';
import { joinLines, planShellResult, ShellOutput } from '../shell-output';
import { grepCommand } from '../text-filters/grep';
import { headCommand } from '../text-filters/head';
import { sortCommand } from '../text-filters/sort';
import { tailCommand } from '../text-filters/tail';
import { uniqCommand } from '../text-filters/uniq';
import { wcCommand } from '../text-filters/wc';
import { toolsOf } from './container-process';
import { planNginx } from './nginx-program';
import { exitCodeOfProblem, findPathProblem, shellPathMessage } from './program-path';
import type { PathProblem } from './program-path';
import { planMemoryFiller } from './memory-filler';
import { planApk } from './apk';
import { busyBoxBuildOf } from './busybox-builds';
import { planNslookup, planPing, planWget } from './network-programs';
import { planPs } from './ps';
import { planPsql, planRedisCli } from './service-clients';
import { canSetVariable, environmentOf, KEPT_BY_SHELL, shellKindOf } from './shell-environment';
import type { ContainerShell } from './shell-environment';
import { answerTest } from './test-command';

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
  /** A path that leads to no program, such as "/etc". */
  | { kind: 'bad-path'; path: string; problem: PathProblem }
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
  /** True for the main process and what it runs itself: only these may start a web server. */
  isMainProgram?: boolean;
  /** The shell that starts the program. Missing when Docker starts it. */
  shell?: ContainerShell;
  process: ProgramProcess;
}

const SHARED_PROGRAMS: readonly ShellCommand[] = [
  catCommand,
  cpCommand,
  dateCommand,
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

/** The programs a shell in the container can run, for Tab completion. */
export function listProgramNames(container: Container): string[] {
  const names = [
    ...SHARED_PROGRAMS.map((command) => command.name),
    'env',
    'false',
    'id',
    'printenv',
    'sh',
    'sleep',
    'true',
    'uname',
  ];
  if (toolsOf(container) === 'gnu') {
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
  const [program = ''] = words;
  const problem = findPathProblem(program, context.container, context.workingDir);
  if (problem === 'goes-through-file') {
    return { kind: 'unsupported', what: `running ${program}` };
  }
  if (problem !== null && problem !== 'unknown') {
    return { kind: 'bad-path', path: program, problem };
  }
  const compiled = findCompiledProgram(program, context.container, {
    directory: context.workingDir,
    path: createShellContext(context).env['PATH'] ?? '',
  });
  if (compiled !== null) {
    const output = new ShellOutput();
    output.out(compiled.map((line) => `${line}\n`).join(''));
    return ranWith(createShellContext(context), output, 0);
  }
  if (isFromScratch(context.container)) {
    return { kind: 'not-found', program };
  }
  const result = planKnownProgram(words, context);
  if (result.kind !== 'not-found' || !program.includes('/')) {
    return result;
  }
  // The image surely lacks some programs, such as bash. Of any other, only the path is unknown.
  return isMissingFromImage(result.program, context)
    ? { kind: 'bad-path', path: program, problem: 'no-such-file' }
    : { kind: 'unsupported', what: `running ${program}` };
}

/** An image made "FROM scratch" has only what was copied into it: no shell, and no "ls". */
function isFromScratch({ built }: Container): boolean {
  return built?.baseImageId === '';
}

type PlanOwnProgram = (
  words: readonly string[],
  shellContext: ShellCommandContext,
  context: ProgramContext,
) => ProgramPlan;

/** Programs that print something else in a container than on the student's own computer. */
const OWN_PROGRAMS: ReadonlyMap<string, PlanOwnProgram> = new Map<string, PlanOwnProgram>([
  ['env', (words, shellContext, context) => planEnv(words, shellContext, isFromBash(context))],
  [
    'printenv',
    (words, shellContext, context) => planPrintenv(words, shellContext, isFromBash(context)),
  ],
  ['id', planId],
  ['sleep', planSleep],
  ['test', planTest],
  [
    '[',
    (words, shellContext) =>
      words.at(-1) === ']'
        ? planTest(words.slice(0, -1), shellContext)
        : { kind: 'unsupported', what: ['[', ...words].join(' ') },
  ],
  ['true', (_words, shellContext) => ranWith(shellContext, new ShellOutput(), 0)],
  ['false', (_words, shellContext) => ranWith(shellContext, new ShellOutput(), 1)],
  // Only a shell knows this command that does nothing.
  [
    ':',
    (_words, shellContext, context) =>
      context.shell === undefined
        ? { kind: 'not-found', program: ':' }
        : ranWith(shellContext, new ShellOutput(), 0),
  ],
]);

function planKnownProgram(words: readonly string[], context: ProgramContext): ProgramPlan {
  const [program = '', ...argumentsAfter] = words;
  const shellContext = createShellContext(context);
  const name = program.split('/').pop() ?? program;
  if (name === 'tail' && argumentsAfter.join(' ') === '/dev/zero') {
    return planMemoryFiller(context);
  }
  const shared = SHARED_PROGRAMS.find((command) => command.name === name);
  if (shared !== undefined) {
    return planShared(shared, argumentsAfter, shellContext);
  }
  const own = OWN_PROGRAMS.get(name);
  if (own !== undefined) {
    return own(argumentsAfter, shellContext, context);
  }
  return name === 'sh' || name === 'bash'
    ? planShellIfPresent(name, argumentsAfter, context)
    : planOther(name, argumentsAfter, context);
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
const SHELL_BUILTINS = new Set([
  ':',
  '[',
  'cd',
  'echo',
  'exit',
  'export',
  'false',
  'pwd',
  'test',
  'true',
]);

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
  const image = findImageOf(context.machine, container);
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
  'apt-get': (words, context) => needEngineData('packages').planAptGet(words, context),
  curl: (words, context) => needEngineData('network-tools').curl(words, context),
  ip: (words, context) => needEngineData('network-tools').ip(words, context),
  nginx: planNginx,
  nslookup: planNslookup,
  ping: planPing,
  ps: planPs,
  psql: planPsql,
  'redis-cli': planRedisCli,
  top: (words, context) => needEngineData('live-screens').planTopProgram(words, context),
  uname: (words, context) =>
    ranOrUnsupported(
      planUname(words, createShellContext(context), unameStyleOf(context.container)),
    ),
  wget: planWget,
};

/** They run files that the student wrote, in the images of Node.js, Python and Go. */
const LANGUAGE_PROGRAMS = ['go', 'node', 'nodejs', 'npm', 'pip', 'pip3', 'python', 'python3'];
/** Programs in src/engine/app-programs, which a page loads only when it needs them. */
const APP_PROGRAMS = new Set([
  ...LANGUAGE_PROGRAMS,
  'addgroup',
  'adduser',
  'chmod',
  'chown',
  'groupadd',
  'useradd',
]);

/** The message of these names the line of the student's file, so a shell around them keeps it. */
function runsStudentFiles(name: string): boolean {
  return LANGUAGE_PROGRAMS.includes(name.split('/').pop() ?? '');
}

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
  if (APP_PROGRAMS.has(name) && isInImage(context.container, name)) {
    return needEngineData('app-programs').plan(name, argumentsAfter, context);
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
  return name === 'bash' && toolsOf(context.container) === 'busybox';
}

export function createShellContext(context: ProgramContext): ShellCommandContext {
  const { container, machine } = context;
  const tools = toolsOf(container);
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
    user: nameOfUser(context),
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

/** "docker run -u 1000" runs as the user with that number, when there is one. */
function nameOfUser({ container, user }: ProgramContext): string {
  return findUser(container, user)?.name ?? user;
}

function ranWith(context: ShellCommandContext, output: ShellOutput, exitCode: number) {
  const plan = planShellResult(context.machine, { output, exitCode, title: 'Run' });
  return { kind: 'ran' as const, plan, runsForMs: 0 };
}

/** bash adds "_" to what it starts, but not when a script turns into the program. */
function isFromBash({ shell }: ProgramContext): boolean {
  return shell?.kind === 'bash' && shell.isStartScript !== true;
}

/** The variables come in the order Docker or the shell made them. */
function planEnv(
  words: readonly string[],
  context: ShellCommandContext,
  isFromBash: boolean,
): ProgramPlan {
  if (words.length > 0) {
    return { kind: 'unsupported', what: ['env', ...words].join(' ') };
  }
  return listVariables('env', context, isFromBash);
}

/** With names, only their values, and exit code 1 when one of them is not set. */
function planPrintenv(
  names: readonly string[],
  context: ShellCommandContext,
  isFromBash: boolean,
): ProgramPlan {
  if (names.length === 0) {
    return listVariables('printenv', context, isFromBash);
  }
  const plan = planPrintValues(names, context);
  return plan === null
    ? { kind: 'unsupported', what: ['printenv', ...names].join(' ') }
    : { kind: 'ran', plan, runsForMs: 0 };
}

function listVariables(
  program: 'env' | 'printenv',
  context: ShellCommandContext,
  isFromBash: boolean,
): ProgramPlan {
  const output = new ShellOutput();
  const lines = Object.entries(context.env).map(([name, value]) => `${name}=${value}`);
  if (isFromBash) {
    lines.push(`_=/usr/bin/${program}`);
  }
  output.out(`${lines.join('\n')}\n`);
  return ranWith(context, output, 0);
}

/** "id" and "id NAME", from /etc/passwd and /etc/group. */
function planId(
  words: readonly string[],
  shellContext: ShellCommandContext,
  { container }: ProgramContext,
): ProgramPlan {
  const [typed = shellContext.user] = words;
  const user = findUser(container, typed);
  if (words.length > 1 || typed.startsWith('-') || user === null) {
    return { kind: 'unsupported', what: ['id', ...words].join(' ') };
  }
  const output = new ShellOutput();
  output.out(`${describeIds(user, groupsOf(container), shellContext.tools)}\n`);
  return ranWith(shellContext, output, 0);
}

function describeIds(user: User, groups: readonly Group[], tools: ToolSet): string {
  const withName = (id: number, name: string | undefined) =>
    name === undefined ? String(id) : `${String(id)}(${name})`;
  const own = withName(user.gid, groups.find(({ gid }) => gid === user.gid)?.name);
  const joined = groups
    .filter(({ members }) => members.includes(user.name))
    .map(({ gid, name }) => withName(gid, name));
  // BusyBox names the own group again when the user is listed in it.
  const all = tools === 'busybox' ? [own, ...joined] : [...new Set([own, ...joined])];
  const name = /^\d+$/.test(user.name) ? undefined : user.name;
  return `uid=${withName(user.uid, name)} gid=${own} groups=${all.join(',')}`;
}

function planTest(words: readonly string[], context: ShellCommandContext): ProgramPlan {
  const answer = answerTest(words, context);
  return answer === null
    ? { kind: 'unsupported', what: ['test', ...words].join(' ') }
    : ranWith(context, new ShellOutput(), answer ? 0 : 1);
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

/** "sh -ec" also ends the line at the first command that fails. */
const LINE_ENDS_AT_FAILURE = '-ec';

/**
 * "sh -c '...'" runs a short line of commands joined by &&, || and ;, with > and >>. Pipes
 * inside it come with the full shell in planLine.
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
  // The words after the line are its $0, $1 and so on, which the simulator cannot fill in.
  const needsWords = rest.length > 0 && /\$\{?[\d@*#]/.test(line ?? '');
  const isLine = flag === '-c' || flag === LINE_ENDS_AT_FAILURE;
  if (!isLine || line === undefined || needsWords) {
    return { kind: 'unsupported', what: [name, ...words].join(' ') };
  }
  return runShellLine(name, line, context, flag);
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
  /** Where the output of the command that runs now goes. */
  routing: Routing;
  /** The line of the student's own program that the simulator does not understand. */
  unsupportedPart: string | null;
  /** What that command printed for its files so far. */
  caughtOutput: Map<FileDestination, string>;
}

const TO_TERMINAL: Routing = { stdout: { kind: 'terminal' }, stderr: { kind: 'terminal' } };

function runShellLine(
  name: 'sh' | 'bash',
  line: string,
  context: ProgramContext,
  flag: string,
): ProgramPlan {
  const unsupported: ProgramPlan = { kind: 'unsupported', what: `${name} ${flag} '${line}'` };
  const parsed = parseLine(line);
  if (parsed.kind !== 'parsed') {
    return unsupported;
  }
  const loopBody = readEndlessLoop(parsed.items);
  if (loopBody === null && usesKeywords(parsed.items)) {
    return unsupported;
  }
  const run: ShellRun = {
    builder: new PlanBuilder(context.machine),
    exitCode: 0,
    runsForMs: 0,
    stepCount: 0,
    lastCommandStep: Number.POSITIVE_INFINITY,
    shellCommand: `${name} ${flag} ${line}`,
    directory: context.workingDir === '' ? '/' : context.workingDir,
    exported: exportedToShell(context),
    shell: createLineShell(name, context),
    routing: TO_TERMINAL,
    unsupportedPart: null,
    caughtOutput: new Map(),
  };
  if (loopBody !== null) {
    return runLoopRound(name, loopBody, context, run) ?? unsupported;
  }
  if (runItems(name, parsed.items, context, run, flag === LINE_ENDS_AT_FAILURE) === 'unsupported') {
    return run.unsupportedPart === null
      ? unsupported
      : { kind: 'unsupported', what: run.unsupportedPart };
  }
  return finishShell(name, run, run.exitCode, context);
}

/** Runs the commands of the line until its end, "exit", or a failure that ends it. */
function runItems(
  name: 'sh' | 'bash',
  items: readonly ListItem[],
  context: ProgramContext,
  run: ShellRun,
  endsAtFailure: boolean,
): 'done' | 'unsupported' {
  for (const [index, item] of items.entries()) {
    if (!shouldRun(item.runsWhen, run.exitCode)) {
      continue;
    }
    const next = runItem(name, item, context, run, item === items.at(-1));
    if (next === 'unsupported') {
      return 'unsupported';
    }
    // The result of a command before "&&" or "||" is only a question to the shell.
    const isQuestion = (items[index + 1]?.runsWhen ?? 'always') !== 'always';
    if (next === 'end' || (endsAtFailure && run.exitCode !== 0 && !isQuestion)) {
      return 'done';
    }
  }
  return 'done';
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
  if (context.process.pid !== 1 || isInsideShell(context)) {
    return null;
  }
  if (isBusyRound(body)) {
    return planBusyLoop(run.builder);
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

/** No command runs next to the shell, so nothing is left for Ctrl+C: process 1 ignores it. */
function planBusyLoop(builder: PlanBuilder): ProgramPlan {
  builder.addStep({
    title: 'Keep a CPU busy',
    narration: 'The loop never waits, so it takes all the CPU time it can get.',
  });
  return { kind: 'ran', plan: builder.succeed(), runsForMs: null };
}

/** "sh -c 'sh -c ...'", but not the shell that an image's start script turns into. */
function isInsideShell({ shell }: ProgramContext): boolean {
  return shell !== undefined && shell.isStartScript !== true;
}

/** The command of one part of the line, or null for a pipe. */
function singleCommandOf(item: ListItem): SimpleCommand | null {
  const [command, ...piped] = item.pipeline.commands;
  return command === undefined || piped.length > 0 ? null : command;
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
  const command = singleCommandOf(item);
  if (command === null || readAllWords(command).some(hasSubstitution)) {
    return 'unsupported';
  }
  const expansion = shellExpansion(context, run);
  const [firstWord] = command.words;
  if (firstWord !== undefined && isAssignment(firstWord)) {
    const isSet =
      command.redirections.length === 0 && runAssignments(command.words, expansion, context, run);
    return isSet ? 'go-on' : 'unsupported';
  }
  const routed = routeOutput(TO_TERMINAL, command.redirections, (word) =>
    expandWordToText(word, expansion),
  );
  if (routed.kind === 'unsupported') {
    return 'unsupported';
  }
  const opened = openFiles(routed.routing, context, run);
  if (opened !== 'opened') {
    return opened === 'refused' ? 'go-on' : 'unsupported';
  }
  const words = expandWords(command.words, expansion);
  return runWithOutput(routed.routing, run, context, () =>
    runWords(name, words, context, run, isLast),
  );
}

/** The output of the command goes where ">" says, and the next command prints as usual. */
function runWithOutput(
  routing: Routing,
  run: ShellRun,
  context: ProgramContext,
  runCommand: () => 'go-on' | 'end' | 'unsupported',
): 'go-on' | 'end' | 'unsupported' {
  run.routing = routing;
  const next = runCommand();
  run.routing = TO_TERMINAL;
  return next !== 'unsupported' && writeCaughtOutput(context, run) ? next : 'unsupported';
}

function readAllWords({ words, redirections }: SimpleCommand): Word[] {
  const targets = redirections.flatMap(({ target }) =>
    target.kind === 'file' ? [target.word] : [],
  );
  return [...words, ...targets];
}

/** Runs one command of the line, and says whether the line goes on after it. */
function runWords(
  name: 'sh' | 'bash',
  words: readonly string[],
  context: ProgramContext,
  run: ShellRun,
  isLast: boolean,
): 'go-on' | 'end' | 'unsupported' {
  // A line such as "> /new.txt" only makes the file.
  if (words.length === 0) {
    run.exitCode = 0;
    return 'go-on';
  }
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

/** The shell creates or empties the files after ">" before the command runs. */
function openFiles(
  routing: Routing,
  context: ProgramContext,
  run: ShellRun,
): 'opened' | 'refused' | 'unsupported' {
  for (const file of fileDestinations(routing)) {
    const result = writeRedirectedFile(createShellContext(inLine(context, run)), {
      typedPath: file.typedPath,
      text: '',
      isAppend: file.isAppend,
    });
    if (result.kind === 'unsupported') {
      return 'unsupported';
    }
    if (result.kind === 'refused') {
      run.exitCode = result.exitCode;
      addRunStep(run, { title: 'Error', output: [errorLine(result.message)] });
      return 'refused';
    }
    if (result.events.length > 0) {
      addRunStep(run, { title: `Open ${file.typedPath}`, events: result.events });
    }
  }
  return 'opened';
}

/** Puts what the command printed into the files. False when the simulator cannot. */
function writeCaughtOutput(context: ProgramContext, run: ShellRun): boolean {
  const { caughtOutput } = run;
  run.caughtOutput = new Map();
  // A command that never ends would go on writing, and the simulator writes once.
  if (caughtOutput.size > 0 && run.runsForMs === null) {
    return false;
  }
  for (const [file, text] of caughtOutput) {
    const result = writeRedirectedFile(createShellContext(inLine(context, run)), {
      typedPath: file.typedPath,
      text,
      isAppend: true,
    });
    if (result.kind !== 'written') {
      return false;
    }
    addRunStep(run, { title: `Write ${file.typedPath}`, events: result.events });
  }
  return true;
}

/** Adds a step to the line. What goes to a file is kept until the command has ended. */
function addRunStep(run: ShellRun, step: StepInput): void {
  const { shown, written } = sortOutput(step.output ?? [], run.routing);
  for (const { file, line } of written) {
    run.caughtOutput.set(file, (run.caughtOutput.get(file) ?? '') + joinLines([line]));
  }
  run.builder.addStep({ ...step, output: shown });
  run.stepCount += 1;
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
  const kind = shellKindOf(name, toolsOf(context.container));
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
    isTerminal: context.isTerminal && run.routing.stdout.kind === 'terminal',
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
  return shell === 'sh' && toolsOf(context.container) === 'gnu';
}

/** The shell says why it could not start a program. False when its words are not recorded. */
function noteFailedStart(
  result: Extract<ProgramPlan, { kind: 'not-found' | 'bad-path' }>,
  words: readonly string[],
  run: ShellRun,
): boolean {
  const isNotFound = result.kind === 'not-found';
  const message = isNotFound
    ? notFoundMessage({ shellKind: run.shell.kind, runsShellLine: true }, words[0] ?? '')
    : shellPathMessage(run.shell, result.path, result.problem);
  if (message === null) {
    return false;
  }
  run.exitCode = isNotFound ? 127 : exitCodeOfProblem(result.problem);
  const title = isNotFound ? 'Not found' : 'Not a program';
  addRunStep(run, { title, output: [errorLine(message)] });
  return true;
}

/** The shell was waiting for the program, and says how it ended. */
function noteKill(run: ShellRun): void {
  run.builder.addStep({ title: 'Killed', output: [errorLine('Killed')] });
  run.stepCount += 1;
}

function sumOfTimes(first: number | null, second: number | null): number | null {
  return first === null || second === null ? null : first + second;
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
    run.unsupportedPart = runsStudentFiles(words[0] ?? '') ? result.what : null;
    return result.what;
  }
  if (result.kind !== 'ran') {
    return noteFailedStart(result, words, run) ? null : words.join(' ');
  }
  for (const step of result.plan.steps) {
    addRunStep(run, step);
  }
  run.exitCode = result.plan.exitCode;
  const isReplaced = isLast && !isDash(name, context);
  if (wasKilled(result.plan) && !isReplaced) {
    if (run.shell.kind === 'bash') {
      return words.join(' ');
    }
    noteKill(run);
  }
  run.runsForMs = sumOfTimes(run.runsForMs, result.runsForMs);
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

function wasKilled(plan: CommandPlan): boolean {
  return plan.steps.some((step) =>
    step.events.some(({ type }) => type === 'container.memory-exhausted'),
  );
}

function errorLine(text: string): OutputLine {
  return { stream: 'stderr', text, tone: 'error', replaceKey: null, hasNewline: true };
}
