import { containerFileView, lookUp } from '../files/file-view';
import { normalisePath } from '../files/paths';
import { planShellResult, ShellOutput } from '../commands/shell-output';
import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import { createShellContext } from '../commands/in-container/programs';
import type { AppServer } from '../types/machine';
import type { PrintedLine, ProgramResult, ProgramSurroundings } from './app-program';

/* What "node server.js" and "python app.py" have in common: reading the file, and the plan. */

/** A program of the student with the file it comes from. "[eval]" or "<string>" without one. */
export interface AppSource {
  program: AppServer['program'];
  source: string;
  path: string;
}

export type FoundSource =
  { kind: 'found'; source: string } | { kind: 'missing' } | { kind: 'unsupported'; what: string };

/** Where the program runs, never empty. */
export function directoryOf({ workingDir }: ProgramContext): string {
  return workingDir === '' ? '/' : workingDir;
}

/** The full path of a typed one. Python joins them without tidying up, so that is not done here. */
export function joinPath(directory: string, typedPath: string): string {
  return typedPath.startsWith('/') ? typedPath : `${directory}/${typedPath}`;
}

export function readSource(context: ProgramContext, path: string): FoundSource {
  const found = lookUp(containerFileView(context.container), normalisePath(path));
  if (found.kind === 'missing') {
    return { kind: 'missing' };
  }
  if (found.kind === 'unknown' || found.entry.kind !== 'file' || found.entry.content === null) {
    return { kind: 'unsupported', what: `running ${path}` };
  }
  return { kind: 'found', source: found.entry.content };
}

export function describeSurroundings(
  context: ProgramContext,
  packages: readonly string[],
): ProgramSurroundings {
  const { env, hostname } = createShellContext(context);
  return { env, hostname, packages };
}

/** Turns what the small program did into a plan for the container. */
export function planRun(
  context: ProgramContext,
  app: AppSource,
  result: Exclude<ProgramResult, { kind: 'missing-module' }>,
  surroundings: ProgramSurroundings,
): ProgramPlan {
  if (result.kind === 'not-understood') {
    const place = result.line === null ? '' : `line ${String(result.line)} of `;
    return { kind: 'unsupported', what: `${place}the program ${app.path}` };
  }
  const { server } = result;
  if (server === null) {
    return planPrinted(context, result.printed, result.exitCode, `Run ${app.path}`);
  }
  // Real programs say that the port is taken, or wait until somebody ends them by hand.
  if (context.isMainProgram !== true || context.container.server !== null) {
    return { kind: 'unsupported', what: `a web server that is not started with its container` };
  }
  const plan = planShellResult(context.machine, {
    output: outputOf(result.printed),
    exitCode: 0,
    title: 'Start the web server',
    narration: `The program opens port ${String(server.port)} inside the container and waits for requests.`,
    events: [
      {
        type: 'container.server-started',
        containerId: context.container.id,
        server: {
          ...app,
          port: server.port,
          isOnlyLocal: server.isOnlyLocal,
          env: { ...surroundings.env },
          packages: [...surroundings.packages],
        },
      },
    ],
  });
  return { kind: 'ran', plan, runsForMs: null };
}

export function planPrinted(
  context: ProgramContext,
  printed: readonly PrintedLine[],
  exitCode: number,
  title: string,
): ProgramPlan {
  const plan = planShellResult(context.machine, { output: outputOf(printed), exitCode, title });
  return { kind: 'ran', plan, runsForMs: 0 };
}

/** A program that stops with an error text of Node.js or Python. */
export function planFailure(
  context: ProgramContext,
  errorText: string,
  exitCode: number,
  printed: readonly PrintedLine[] = [],
): ProgramPlan {
  const errorLines = errorText.split('\n').map((text): PrintedLine => ({ stream: 'stderr', text }));
  return planPrinted(context, [...printed, ...errorLines], exitCode, 'Error');
}

function outputOf(printed: readonly PrintedLine[]): ShellOutput {
  const output = new ShellOutput();
  for (const { stream, text } of printed) {
    if (stream === 'stderr') {
      output.error(text);
    } else {
      output.out(`${text}\n`);
    }
  }
  return output;
}

/** True for a folder that is surely there, such as "/app/node_modules/express". */
export function hasFolder(context: ProgramContext, path: string): boolean {
  const found = lookUp(containerFileView(context.container), path);
  return found.kind === 'found' && found.entry.kind === 'directory';
}
