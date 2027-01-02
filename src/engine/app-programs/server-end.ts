import type { SignalTarget, StopSignal } from '../behaviours/main-process';
import { mainWordsOf } from '../behaviours/main-words';
import type { AppServer, Container, LogLine } from '../types/machine';
import { npmLogNote } from './npm-messages';

/*
 * How the student's web server ends when it is asked to. As process 1, Node.js and Python
 * ignore SIGTERM, and Node.js ignores Ctrl+C too, so Docker has to kill them. npm passes the
 * signal on to its script and reports it. Recorded in docs/real-output/28-small-web-servers.md.
 */

export interface ServerEnd {
  exitCode: number;
  logs: LogLine[];
}

export interface SignalToServer {
  name: StopSignal;
  target: SignalTarget;
}

export type AskedEnd = ServerEnd | 'ignores' | 'unsupported';

const INTERRUPTED_EXIT_CODE = 130;

export function endOfAppServer(
  container: Container,
  signal: SignalToServer,
  atMs: number,
): AskedEnd {
  const [program = ''] = mainWordsOf(container);
  const isInShell = program === 'npm' || /(^|\/)(ba)?sh$/.test(program);
  // The terminal reaches the programs inside the shell too, which was not recorded.
  if (isInShell && signal.target === 'every-process') {
    return 'unsupported';
  }
  // Linux drops a signal that process 1 did not ask for.
  if (program === 'npm' && signal.name !== 'SIGQUIT') {
    return endOfNpm(container, signal.name, atMs);
  }
  const { server } = container;
  const isPython = program.startsWith('python') && server?.program === 'python';
  return isPython && signal.name === 'SIGINT' ? endOfPython(server, atMs) : 'ignores';
}

/** Python is the one that listens to SIGINT, and ends with an error. */
function endOfPython({ source, path }: AppServer, atMs: number): AskedEnd {
  const lines = interruptTraceback(source, path);
  return lines === null
    ? 'unsupported'
    : { exitCode: INTERRUPTED_EXIT_CODE, logs: toLogs(lines, atMs) };
}

function endOfNpm(container: Container, signal: string, atMs: number): AskedEnd {
  const script = container.programs.started.find(({ command }) => command.startsWith('sh -c '));
  const program = script ?? container.programs.started.find(({ parentPid }) => parentPid === 1);
  if (program === undefined) {
    return 'unsupported';
  }
  const lines = [
    `npm error path ${container.workingDir}`,
    'npm error command failed',
    `npm error signal ${signal}`,
    `npm error command sh -c ${program.command.replace(/^sh -c /, '')}`,
    npmLogNote(atMs),
  ];
  return { exitCode: 1, logs: toLogs(lines, atMs) };
}

function toLogs(lines: readonly string[], atMs: number): LogLine[] {
  return lines.map((text) => ({ atMs, stream: 'stderr', text }));
}

/** Null when "serve_forever" is called inside a function, which adds more places. */
function interruptTraceback(source: string, path: string): string[] | null {
  const lines = source.split('\n');
  const index = lines.findIndex((line) => /\.serve_forever\(\)\s*$/.test(line));
  const call = lines[index]?.trim();
  if (call === undefined || isInsideFunction(lines, index)) {
    return null;
  }
  const marks = '~'.repeat(call.length - '()'.length);
  return [
    'Traceback (most recent call last):',
    `  File "${path}", line ${String(index + 1)}, in <module>`,
    `    ${call}`,
    `    ${marks}^^`,
    '  File "/usr/local/lib/python3.14/socketserver.py", line 235, in serve_forever',
    '    ready = selector.select(poll_interval)',
    '  File "/usr/local/lib/python3.14/selectors.py", line 398, in select',
    '    fd_event_list = self._selector.poll(timeout)',
    'KeyboardInterrupt',
  ];
}

function isInsideFunction(lines: readonly string[], index: number): boolean {
  let indent = indentOf(lines[index] ?? '');
  for (let above = index - 1; above >= 0 && indent > 0; above -= 1) {
    const line = lines[above] ?? '';
    if (line.trim() === '' || indentOf(line) >= indent) {
      continue;
    }
    if (/^\s*def /.test(line)) {
      return true;
    }
    indent = indentOf(line);
  }
  return false;
}

function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}
