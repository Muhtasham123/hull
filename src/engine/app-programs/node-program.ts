import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import { baseName, childPath, normalisePath, parentDirectory } from '../files/paths';
import type { ProgramResult } from './app-program';
import { runNodeProgram } from './node-runtime';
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
 * "node server.js" and "node -e '...'" in a container. Error texts from
 * docs/real-output/25-run-in-a-build.md and 28-small-web-servers.md.
 */

const SIMULATED_PACKAGES = ['express'];

export function planNode(words: readonly string[], context: ProgramContext): ProgramPlan {
  const [first, second] = words;
  const version = context.container.env['NODE_VERSION'] ?? '';
  if (first === undefined) {
    return planPrompt(context);
  }
  if (first === '--version' || first === '-v') {
    return planPrinted(context, [{ stream: 'stdout', text: `v${version}` }], 0, 'Show the version');
  }
  if (first === '-e' && second !== undefined && words.length === 2) {
    return runSource(context, { source: second, path: '[eval]' });
  }
  if (first.startsWith('-')) {
    return { kind: 'unsupported', what: ['node', ...words].join(' ') };
  }
  const path = normalisePath(joinPath(directoryOf(context), first));
  const found = readSource(context, path);
  if (found.kind === 'missing') {
    return hasOtherEnding(context, path)
      ? { kind: 'unsupported', what: `running ${path} without the end of its name` }
      : planFailure(context, moduleError(path, version), 1);
  }
  return found.kind === 'found'
    ? runSource(context, { source: found.source, path })
    : { kind: 'unsupported', what: found.what };
}

/** With no keyboard, node reads an empty program and ends. */
function planPrompt(context: ProgramContext): ProgramPlan {
  return context.process.terminal === '?'
    ? planPrinted(context, [], 0, 'Run')
    : { kind: 'unsupported', what: 'the prompt of node, where you type JavaScript' };
}

/** "node server" finds "server.js", and "node ." reads package.json. */
function hasOtherEnding(context: ProgramContext, path: string): boolean {
  return (
    readSource(context, `${path}.js`).kind !== 'missing' || baseName(path).split('.').length > 2
  );
}

function runSource(
  context: ProgramContext,
  { source, path }: { source: string; path: string },
): ProgramPlan {
  const folder = path === '[eval]' ? directoryOf(context) : parentDirectory(path);
  const packages = SIMULATED_PACKAGES.filter((name) => isInstalled(context, folder, name));
  const surroundings = describeSurroundings(context, packages);
  const result: ProgramResult = runNodeProgram(source, surroundings);
  if (result.kind !== 'missing-module') {
    return planRun(context, { program: 'node', source, path }, result, surroundings);
  }
  const place = findRequire(source, result.name);
  return place === null || path === '[eval]'
    ? { kind: 'unsupported', what: `the program ${path} without the package ${result.name}` }
    : planFailure(
        context,
        packageError(result.name, `${path}:${place}`, path, surroundings.env['NODE_VERSION'] ?? ''),
        1,
        result.printed,
      );
}

/** Node.js looks for "node_modules" in the folder of the program and in every one above it. */
function isInstalled(context: ProgramContext, folder: string, name: string): boolean {
  let current = folder;
  for (;;) {
    if (hasFolder(context, childPath(childPath(current, 'node_modules'), name))) {
      return true;
    }
    if (current === '/') {
      return false;
    }
    current = parentDirectory(current);
  }
}

/** "1:17": the line and the column of the "require" that fails. Null for an "import". */
function findRequire(source: string, name: string): string | null {
  const match = new RegExp(`require\\(\\s*['"\`]${name}['"\`]`).exec(source);
  if (match === null) {
    return null;
  }
  const before = source.slice(0, match.index).split('\n');
  return `${String(before.length)}:${String((before.at(-1)?.length ?? 0) + 1)}`;
}

const LOADER = 'node:internal/modules/cjs/loader';
const FIRST_FRAMES = [
  `    at Module._resolveFilename (${LOADER}:1576:15)`,
  `    at wrapResolveFilename (${LOADER}:1118:27)`,
  `    at defaultResolveImplForCJSLoading (${LOADER}:1142:10)`,
  `    at resolveForCJSWithHooks (${LOADER}:1169:12)`,
  `    at Module._load (${LOADER}:1343:5)`,
  `    at wrapModuleLoad (${LOADER}:261:19)`,
];
const THROWN = [`${LOADER}:1580`, '  throw err;', '  ^', ''];

/** "node nope.js" */
function moduleError(path: string, version: string): string {
  return [
    ...THROWN,
    `Error: Cannot find module '${path}'`,
    ...FIRST_FRAMES,
    '    at Module.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:154:5)',
    '    at node:internal/main/run_main_module:33:47 {',
    "  code: 'MODULE_NOT_FOUND',",
    '  requireStack: []',
    '}',
    '',
    `Node.js v${version}`,
  ].join('\n');
}

/** "require('express')" without "npm install". */
function packageError(name: string, place: string, path: string, version: string): string {
  return [
    ...THROWN,
    `Error: Cannot find module '${name}'`,
    'Require stack:',
    `- ${path}`,
    ...FIRST_FRAMES,
    `    at Module.require (${LOADER}:1686:12)`,
    '    at require (node:internal/modules/helpers:157:16)',
    `    at Object.<anonymous> (${place})`,
    `    at Module._compile (${LOADER}:1941:14) {`,
    "  code: 'MODULE_NOT_FOUND',",
    `  requireStack: [ '${path}' ]`,
    '}',
    '',
    `Node.js v${version}`,
  ].join('\n');
}
