import { planShellResult, ShellOutput } from '../commands/shell-output';
import { createShellContext } from '../commands/in-container/programs';
import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import { childPath, normalisePath } from '../files/paths';
import type { MachineEvent } from '../types/events';
import type { FileEntry } from '../types/machine';
import { readGoProgram } from './read-go';
import { directoryOf, hasFolder, joinPath, planFailure, planPrinted, readSource } from './run-app';

/*
 * "go build" and "go run" for the smallest programs. Texts and sizes from
 * docs/real-output/25-run-in-a-build.md.
 */

/** From "go version" in the recorded image. */
const VERSION_LINE = 'go version go1.27.5 linux/amd64';
/** The recorded size of a program that only prints. */
const PROGRAM_BYTES = 2_342_257;
/** The first build compiles Go's own library, and keeps it here. */
const LIBRARY_CACHE_BYTES = 34_050_000;
const FIRST_BUILD_MS = 3000;
const NEXT_BUILD_MS = 800;
const NO_MODULE =
  "go: go.mod file not found in current directory or any parent directory; see 'go help modules'";

interface Build {
  lines: string[];
  moduleName: string;
}

export function planGo(words: readonly string[], context: ProgramContext): ProgramPlan {
  const typed = ['go', ...words].join(' ');
  const [action, ...rest] = words;
  if (typed === 'go version') {
    return planPrinted(context, [{ stream: 'stdout', text: VERSION_LINE }], 0, 'Show the version');
  }
  const order = readOrder(action, rest);
  if (order === null) {
    return { kind: 'unsupported', what: typed };
  }
  const build = compile(context);
  if ('kind' in build) {
    return build;
  }
  const outputPath = order.outputPath ?? build.moduleName.split('/').pop() ?? 'main';
  const path = normalisePath(joinPath(directoryOf(context), outputPath));
  // With a folder after -o, go chooses the name inside it.
  if (outputPath.endsWith('/') || hasFolder(context, path)) {
    return { kind: 'unsupported', what: typed };
  }
  return planBuild(context, build, order.isRun ? null : path);
}

interface Order {
  isRun: boolean;
  /** Null when go chooses the name itself. */
  outputPath: string | null;
}

const MAIN_FILES = ['main.go', './main.go'];

/** "build [-o FILE] [.]" or "run ." */
function readOrder(action: string | undefined, words: readonly string[]): Order | null {
  if (action === 'run') {
    const isKnown = words.length === 1 && ['.', ...MAIN_FILES].includes(words[0] ?? '');
    return isKnown ? { isRun: true, outputPath: null } : null;
  }
  if (action !== 'build') {
    return null;
  }
  const [flag, outputPath, ...sources] = words;
  if (flag === '-o' && outputPath !== undefined) {
    const [source = '.', ...others] = sources;
    return others.length === 0 && ['.', ...MAIN_FILES].includes(source)
      ? { isRun: false, outputPath }
      : null;
  }
  // "go build main.go" would call its program "main".
  return isPackage(words) ? { isRun: false, outputPath: null } : null;
}

/** Nothing or "." for the program in this folder. */
function isPackage(sources: readonly string[]): boolean {
  return sources.length === 0 || (sources.length === 1 && sources[0] === '.');
}

function compile(context: ProgramContext): Build | ProgramPlan {
  const directory = directoryOf(context);
  const moduleFile = readSource(context, childPath(directory, 'go.mod'));
  if (moduleFile.kind === 'missing') {
    return planFailure(context, NO_MODULE, 1);
  }
  const mainPath = childPath(directory, 'main.go');
  const main = readSource(context, mainPath);
  if (moduleFile.kind !== 'found' || main.kind !== 'found') {
    return { kind: 'unsupported', what: `go without the file ${mainPath}` };
  }
  const moduleName = /^module (\S+)\s*$/m.exec(moduleFile.source)?.[1];
  if (moduleName === undefined || /^\s*require\b/m.test(moduleFile.source)) {
    return { kind: 'unsupported', what: 'a go.mod that asks for other modules' };
  }
  const program = readGoProgram(main.source);
  switch (program.kind) {
    case 'prints':
      return { lines: program.lines, moduleName };
    case 'undefined': {
      const place = `./main.go:${String(program.line)}:${String(program.column)}`;
      return planFailure(context, `# ${moduleName}\n${place}: undefined: ${program.name}`, 1);
    }
    case 'not-understood':
      return {
        kind: 'unsupported',
        what: `line ${String(program.line)} of the program ${mainPath}`,
      };
  }
}

/** Writes the program to a path, or runs it at once when the path is null. */
function planBuild(context: ProgramContext, build: Build, path: string | null): ProgramPlan {
  const shell = createShellContext(context);
  const owner = { owner: shell.user, group: shell.user, modifiedAtMs: context.nowMs };
  const cachePath = childPath(shell.homeDirectory, '.cache');
  const isFirstBuild = !hasFolder(context, cachePath);
  const files: [string, FileEntry][] = [];
  if (isFirstBuild) {
    const unknownBytes = LIBRARY_CACHE_BYTES;
    files.push([cachePath, { kind: 'directory', mode: 'drwxr-xr-x', ...owner, unknownBytes }]);
  }
  if (path !== null) {
    files.push([
      path,
      {
        kind: 'file',
        mode: '-rwxr-xr-x',
        ...owner,
        content: null,
        sizeBytes: PROGRAM_BYTES,
        prints: build.lines,
      },
    ]);
  }
  const output = new ShellOutput();
  if (path === null) {
    output.out(build.lines.map((line) => `${line}\n`).join(''));
  }
  const durationMs = isFirstBuild ? FIRST_BUILD_MS : NEXT_BUILD_MS;
  const plan = planShellResult(context.machine, {
    output,
    exitCode: 0,
    title: 'Compile the program',
    narration: 'go turns the source code into one file that runs without Go.',
    events: files.map(([filePath, entry]): MachineEvent => ({
      type: 'container.file-written',
      containerId: context.container.id,
      path: filePath,
      entry,
    })),
  });
  const steps = plan.steps.map((step) => ({ ...step, durationMs }));
  return { kind: 'ran', plan: { ...plan, steps }, runsForMs: durationMs };
}
