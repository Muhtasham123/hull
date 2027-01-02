import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import { runPythonProgram } from './python-runtime';
import {
  describeSurroundings,
  directoryOf,
  hasFolder,
  joinPath,
  planFailure,
  planPrinted,
  planRun,
  readSource,
} from './run-app';

/*
 * "python app.py" and "python -c '...'" in a container. Error texts from
 * docs/real-output/25-run-in-a-build.md and 28-small-web-servers.md.
 */

const PACKAGE_FOLDER = '/usr/local/lib/python3.14/site-packages';
const KNOWN_PACKAGES = ['flask'];
const NO_SUCH_FILE_EXIT_CODE = 2;

export function planPython(words: readonly string[], context: ProgramContext): ProgramPlan {
  const rest = words[0] === '-u' ? words.slice(1) : words;
  const isUnbuffered = words[0] === '-u' || showsLinesAtOnce(context);
  const [first, second] = rest;
  if (first === undefined) {
    return context.process.terminal === '?'
      ? planPrinted(context, [], 0, 'Run')
      : { kind: 'unsupported', what: 'the prompt of python, where you type Python' };
  }
  if (first === '--version' || first === '-V') {
    const text = `Python ${context.container.env['PYTHON_VERSION'] ?? ''}`;
    return planPrinted(context, [{ stream: 'stdout', text }], 0, 'Show the version');
  }
  if (first === '-c' && second !== undefined && rest.length === 2) {
    return runSource(context, { source: second, path: '<string>' }, isUnbuffered);
  }
  if (first.startsWith('-')) {
    return { kind: 'unsupported', what: ['python', ...words].join(' ') };
  }
  return runFile(first, context, isUnbuffered);
}

/** Without a terminal, Python keeps what it prints until there is a lot of it. */
function showsLinesAtOnce(context: ProgramContext): boolean {
  const { env } = describeSurroundings(context, []);
  return context.process.terminal !== '?' || (env['PYTHONUNBUFFERED'] ?? '') !== '';
}

function runFile(typedPath: string, context: ProgramContext, isUnbuffered: boolean): ProgramPlan {
  const path = joinPath(directoryOf(context), typedPath);
  const found = readSource(context, path);
  switch (found.kind) {
    case 'missing':
      return planFailure(
        context,
        `python: can't open file '${path}': [Errno 2] No such file or directory`,
        NO_SUCH_FILE_EXIT_CODE,
      );
    case 'unsupported':
      return { kind: 'unsupported', what: found.what };
    case 'found':
      return runSource(context, { source: found.source, path }, isUnbuffered);
  }
}

function runSource(
  context: ProgramContext,
  { source, path }: { source: string; path: string },
  isUnbuffered: boolean,
): ProgramPlan {
  const packages = KNOWN_PACKAGES.filter((name) => hasFolder(context, `${PACKAGE_FOLDER}/${name}`));
  const surroundings = describeSurroundings(context, packages);
  const result = runPythonProgram(source, surroundings, isUnbuffered);
  if (result.kind !== 'missing-module') {
    return planRun(context, { program: 'python', source, path }, result, surroundings);
  }
  const importLine = findImport(source, result.name);
  // The error of an import inside a function names more places.
  if (importLine === null || path === '<string>') {
    return { kind: 'unsupported', what: `the program ${path} without the package ${result.name}` };
  }
  const error = [
    'Traceback (most recent call last):',
    `  File "${path}", line ${String(importLine.line)}, in <module>`,
    `    ${importLine.text}`,
    `ModuleNotFoundError: No module named '${result.name}'`,
  ].join('\n');
  return planFailure(context, error, 1, result.printed);
}

function findImport(source: string, name: string): { line: number; text: string } | null {
  const lines = source.split('\n');
  const index = lines.findIndex((line) => new RegExp(`^(import|from) ${name}\\b`).test(line));
  const text = lines[index];
  return text === undefined ? null : { line: index + 1, text: text.trimEnd() };
}
