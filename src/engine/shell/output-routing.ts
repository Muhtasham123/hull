import type { OutputLine } from '../types/plan';
import type { Redirection } from './parser';
import type { Word } from './tokenizer';

/*
 * Where a command's stdout and stderr go. Bash handles redirections from left to right,
 * so "2>&1 > out.txt" sends errors to the screen while "> out.txt 2>&1" sends both to
 * the file.
 */

export type Destination =
  | { kind: 'terminal' }
  /** Into a pipe or a $(...), as text for the next command. */
  | { kind: 'capture' }
  | { kind: 'discard' }
  | { kind: 'file'; typedPath: string; isAppend: boolean };

export type FileDestination = Extract<Destination, { kind: 'file' }>;

export interface Routing {
  stdout: Destination;
  stderr: Destination;
}

export type RoutingResult = { kind: 'routed'; routing: Routing } | { kind: 'unsupported' };

const NULL_DEVICE = '/dev/null';

export function routeOutput(
  initial: Routing,
  redirections: readonly Redirection[],
  expandTarget: (word: Word) => string,
): RoutingResult {
  let routing = initial;
  for (const redirection of redirections) {
    const destination = readDestination(redirection, routing, expandTarget);
    if (destination === null) {
      return { kind: 'unsupported' };
    }
    routing =
      redirection.fileDescriptor === 1
        ? { ...routing, stdout: destination }
        : { ...routing, stderr: destination };
  }
  return { kind: 'routed', routing };
}

function readDestination(
  redirection: Redirection,
  routing: Routing,
  expandTarget: (word: Word) => string,
): Destination | null {
  if (redirection.target.kind === 'stdout') {
    return routing.stdout;
  }
  const typedPath = expandTarget(redirection.target.word);
  if (typedPath === NULL_DEVICE) {
    return { kind: 'discard' };
  }
  // Other devices, such as /dev/stderr, are not simulated.
  if (typedPath.startsWith('/dev/') || typedPath === '') {
    return null;
  }
  return { kind: 'file', typedPath, isAppend: redirection.isAppend };
}

/** The files a command writes to, each once, in the order they appear. */
export function fileDestinations(routing: Routing): FileDestination[] {
  const files: FileDestination[] = [];
  for (const destination of [routing.stdout, routing.stderr]) {
    if (destination.kind === 'file' && !files.includes(destination)) {
      files.push(destination);
    }
  }
  return files;
}

/** What a command printed, by where it goes. Lines for /dev/null are gone. */
export interface SortedOutput {
  shown: OutputLine[];
  captured: OutputLine[];
  written: { file: FileDestination; line: OutputLine }[];
}

export function sortOutput(lines: readonly OutputLine[], routing: Routing): SortedOutput {
  const sorted: SortedOutput = { shown: [], captured: [], written: [] };
  for (const line of lines) {
    const destination = line.stream === 'stdout' ? routing.stdout : routing.stderr;
    if (destination.kind === 'terminal') {
      sorted.shown.push(line);
    } else if (destination.kind === 'capture') {
      sorted.captured.push(line);
    } else if (destination.kind === 'file') {
      sorted.written.push({ file: destination, line });
    }
  }
  return sorted;
}
