import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import { planAsNewProcess } from '../commands/in-container/programs';
import { describePackageProblem } from '../commands/in-container/package-manager';
import { childPath } from '../files/paths';
import { PlanBuilder } from '../plan/plan-builder';
import { findMissingLock, planInstall } from './npm-install';
import { missingScriptLines, noPackageFileLines, npmLogNote } from './npm-messages';
import { readPackageFile } from './package-file';
import type { PackageFile } from './package-file';
import { directoryOf, planFailure, planPrinted, readSource } from './run-app';

/*
 * "npm start", "npm run NAME", "npm ci" and "npm install" in a container. Texts from
 * docs/real-output/25-run-in-a-build.md and 28-small-web-servers.md.
 */

/** From "npm --version" in the recorded images. */
const NPM_VERSION = '11.21.3';
const NO_FILE_EXIT_CODE = 254;
/** npm uses threads before it starts the script, and they take process IDs too. */
const IDS_BEFORE_SCRIPT = 16;
const IDS_AFTER_SCRIPT = 6;
const START_MS = 800;

export function planNpm(words: readonly string[], context: ProgramContext): ProgramPlan {
  const typed = ['npm', ...words].join(' ');
  const [action, ...rest] = words;
  switch (action) {
    case '--version':
    case '-v':
      return planPrinted(context, [{ stream: 'stdout', text: NPM_VERSION }], 0, 'Show the version');
    case 'start':
    case 'run': {
      const names = action === 'run' ? rest : ['start', ...rest];
      const [name = '-'] = names;
      return names.length === 1 && !name.startsWith('-')
        ? planScript(name, context)
        : { kind: 'unsupported', what: typed };
    }
    case 'ci':
      return planAnyInstall('ci', rest, typed, context);
    case 'install':
    case 'i':
      return planAnyInstall('install', rest, typed, context);
    default:
      return { kind: 'unsupported', what: typed };
  }
}

function planAnyInstall(
  action: 'ci' | 'install',
  flags: readonly string[],
  typed: string,
  context: ProgramContext,
): ProgramPlan {
  const missingLock = action === 'ci' ? findMissingLock(context) : null;
  if (missingLock !== null) {
    return missingLock;
  }
  return withPackageFile(context, (file) => {
    const problem = describePackageProblem(context);
    return problem === null
      ? planInstall({
          action,
          flags,
          typed,
          file,
          context,
        })
      : { kind: 'unsupported', what: problem };
  });
}

/** Reads package.json first, as npm does. */
function withPackageFile(
  context: ProgramContext,
  plan: (file: PackageFile) => ProgramPlan,
): ProgramPlan {
  const directory = directoryOf(context);
  const path = childPath(directory, 'package.json');
  const found = readSource(context, path);
  if (found.kind === 'unsupported') {
    return found;
  }
  if (found.kind === 'missing') {
    const lines = [...noPackageFileLines(directory), npmLogNote(context.nowMs)];
    return planFailure(context, lines.join('\n'), NO_FILE_EXIT_CODE);
  }
  const file = readPackageFile(found.source);
  return file === null ? { kind: 'unsupported', what: `npm with this ${path}` } : plan(file);
}

function planScript(name: string, context: ProgramContext): ProgramPlan {
  return withPackageFile(context, (file) => {
    const command = file.scripts[name] ?? defaultScript(name, context);
    if (command === null) {
      // npm words this in another way for "npm start", which was not recorded.
      return name === 'start'
        ? { kind: 'unsupported', what: 'npm start without a "start" script in package.json' }
        : planFailure(
            context,
            [...missingScriptLines(name), npmLogNote(context.nowMs)].join('\n'),
            1,
          );
    }
    return runScript(name, command, file, context);
  });
}

/** Without a script of that name, "npm start" runs server.js if there is one. */
function defaultScript(name: string, context: ProgramContext): string | null {
  const path = childPath(directoryOf(context), 'server.js');
  return name === 'start' && readSource(context, path).kind === 'found' ? 'node server.js' : null;
}

function runScript(
  name: string,
  command: string,
  file: PackageFile,
  context: ProgramContext,
): ProgramPlan {
  const containerId = context.container.id;
  const builder = new PlanBuilder(context.machine);
  const lastPid = context.process.pid + IDS_BEFORE_SCRIPT;
  builder.addStep({
    title: `Start the script "${name}"`,
    narration: `npm reads package.json and starts "${command}" in a shell.`,
    events: [{ type: 'container.programs-started', containerId, lastPid, programs: [] }],
    output: ['', `> ${file.name}@${file.version} ${name}`, `> ${command}`, ''].map((text) => ({
      stream: 'stdout',
      text,
      tone: 'normal',
      replaceKey: null,
      hasNewline: true,
    })),
    durationMs: START_MS,
  });
  const { machine } = builder;
  const container = machine.containers[containerId] ?? context.container;
  const script = planAsNewProcess(
    ['sh', '-c', command],
    { ...context, machine, container, nowMs: context.nowMs + START_MS },
    {
      parentPid: context.process.pid,
      terminal: context.process.terminal,
      isRemembered: context.process.isRemembered,
      idsUsedAfterwards: IDS_AFTER_SCRIPT,
    },
  );
  if (script.kind === 'unsupported') {
    return script;
  }
  if (script.kind !== 'ran') {
    return { kind: 'unsupported', what: `the script "${command}" of npm` };
  }
  if (script.plan.exitCode !== 0) {
    return { kind: 'unsupported', what: `npm run ${name} with a script that fails` };
  }
  return {
    kind: 'ran',
    plan: { ...script.plan, steps: [...builder.succeed().steps, ...script.plan.steps] },
    runsForMs: script.runsForMs === null ? null : START_MS + script.runsForMs,
  };
}
