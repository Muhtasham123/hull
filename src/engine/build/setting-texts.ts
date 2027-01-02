import type { Instruction } from '../dockerfile/instruction';
import type { Healthcheck } from '../types/machine';
import { BuildProblem } from './build-problem';

/** How settings are checked, and how "docker history" shows them. */

const HIGHEST_PORT = 65_535;
/** The signals that the simulator can send to a main process. */
const SIMULATED_SIGNALS = ['SIGTERM', 'SIGQUIT', 'SIGINT', 'SIGKILL'];

/** ["node" "server.js"], as Go prints a list of texts. */
export function quoteWords(words: readonly string[]): string {
  return `[${words.map((word) => JSON.stringify(word)).join(' ')}]`;
}

/** "3000" becomes "3000/tcp", and "3000-3002" three ports. */
export function readPorts(text: string, instruction: Instruction): string[] {
  const [ports = '', protocol = 'tcp'] = text.split('/');
  const [first = '', last = first, ...more] = ports.split('-');
  const numbers = [first, last].map(Number);
  const areNumbers = [first, last].every((port) => /^\d+$/.test(port));
  if (!areNumbers || more.length > 0 || numbers.some((port) => port > HIGHEST_PORT)) {
    throw new BuildProblem('wrong', `invalid containerPort: ${ports}`, instruction);
  }
  if (protocol !== 'tcp' && protocol !== 'udp') {
    throw new BuildProblem('unsupported', `EXPOSE ${text}`);
  }
  const [start = 0, end = start] = numbers;
  const count = Math.max(0, end - start) + 1;
  return Array.from({ length: count }, (_, index) => `${String(start + index)}/${protocol}`);
}

export function readStopSignal(text: string, instruction: Instruction): string {
  const name = text.toUpperCase();
  if (SIMULATED_SIGNALS.includes(name)) {
    return name;
  }
  if (/^SIG[A-Z]{3,4}\d?$/.test(name) || /^\d+$/.test(name)) {
    throw new BuildProblem('unsupported', `STOPSIGNAL ${text}`);
  }
  throw new BuildProblem('wrong', `invalid signal: ${text}`, instruction);
}

export function toHealthcheck({
  command,
  options,
}: Extract<Instruction, { kind: 'healthcheck' }>): Healthcheck {
  if (command === null) {
    return { test: ['NONE'], intervalMs: 0, timeoutMs: 0, startPeriodMs: 0, retries: 0 };
  }
  const test = command.kind === 'shell' ? ['CMD-SHELL', command.line] : ['CMD', ...command.words];
  return { test, ...options };
}

/** As Go prints the settings, recorded in docs/real-output/26-built-images.md. */
export function toHealthcheckText(check: Healthcheck): string {
  return [
    `HEALTHCHECK {Test:[${check.test.join(' ')}]`,
    `Interval:${goDuration(check.intervalMs)}`,
    `Timeout:${goDuration(check.timeoutMs)}`,
    `StartPeriod:${goDuration(check.startPeriodMs)}`,
    'StartInterval:0s',
    `Retries:${String(check.retries)}}`,
  ].join(' ');
}

/** "1m30s", "3s" or "500ms". */
export function goDuration(durationMs: number): string {
  if (durationMs > 0 && durationMs < 1000) {
    return `${String(durationMs)}ms`;
  }
  const seconds = (durationMs % 60_000) / 1000;
  const minutes = Math.floor(durationMs / 60_000);
  const hours = Math.floor(minutes / 60);
  if (hours > 0) {
    return `${String(hours)}h${String(minutes % 60)}m${String(seconds)}s`;
  }
  return minutes > 0 ? `${String(minutes)}m${String(seconds)}s` : `${String(seconds)}s`;
}
