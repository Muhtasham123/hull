import { NotUnderstood } from './program-tree';
import type { Value } from './evaluate';
import { isFunction, ProgramExit } from './evaluate';

/* What running a small program gives, for Node.js and Python alike. */

export interface PrintedLine {
  stream: 'stdout' | 'stderr';
  text: string;
}

/** A server that the program started, which waits for requests until the container stops. */
export interface StartedServer {
  port: number;
  /** True for a server on 127.0.0.1, which nobody outside the container reaches. */
  isOnlyLocal: boolean;
  answer: (request: AppRequest) => AppResponse;
}

export interface AppRequest {
  method: string;
  path: string;
  clientAddress: string;
  atMs: number;
}

export interface AppResponse {
  status: number;
  /** As the program set them, in its order. */
  headers: [name: string, value: string][];
  body: string;
  /** Node.js sends the length only when the whole page came with one "end". */
  hasKnownLength: boolean;
  /** What the program printed while it answered. */
  printed: PrintedLine[];
}

export type ProgramResult =
  | { kind: 'ran'; printed: PrintedLine[]; exitCode: number; server: StartedServer | null }
  /** The program asks for a package that is not installed. */
  | { kind: 'missing-module'; name: string; printed: PrintedLine[] }
  | { kind: 'not-understood'; line: number | null };

/** What a program can find out about the container it runs in. */
export interface ProgramSurroundings {
  env: Readonly<Record<string, string>>;
  hostname: string;
  /** The packages of "npm install" or "pip install" that the program can use. */
  packages: readonly string[];
}

export class MissingModule extends Error {
  constructor(readonly moduleName: string) {
    super(`The module ${moduleName} is not installed.`);
  }
}

/** Collects what the program prints and the server it starts. */
export class ProgramRecorder {
  printed: PrintedLine[] = [];
  server: StartedServer | null = null;

  /** Every line of a text counts for itself, as "docker logs" shows them. */
  print(stream: PrintedLine['stream'], text: string): void {
    this.printed.push(...text.split('\n').map((line) => ({ stream, text: line })));
  }

  startServer(server: StartedServer): void {
    if (this.server !== null) {
      throw new NotUnderstood(null);
    }
    this.server = server;
  }

  /** What was printed since this was asked last. */
  takePrinted(): PrintedLine[] {
    const taken = this.printed;
    this.printed = [];
    return taken;
  }
}

/** Runs the program and turns its special endings into a result. */
export function recordProgram(recorder: ProgramRecorder, run: () => void): ProgramResult {
  let exitCode = 0;
  try {
    run();
  } catch (error) {
    if (error instanceof NotUnderstood) {
      return { kind: 'not-understood', line: error.line };
    }
    if (error instanceof MissingModule) {
      return { kind: 'missing-module', name: error.moduleName, printed: recorder.takePrinted() };
    }
    if (!(error instanceof ProgramExit)) {
      throw error;
    }
    exitCode = error.exitCode;
    recorder.server = null;
  }
  return { kind: 'ran', printed: recorder.takePrinted(), exitCode, server: recorder.server };
}

const HIGHEST_PORT = 65_535;

/** A port as a number, or as the text that a variable such as PORT holds. */
export function readPort(value: Value): number {
  const isNumber = typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value));
  const port = isNumber ? Number(value) : 0;
  if (!Number.isInteger(port) || port < 1 || port > HIGHEST_PORT) {
    throw new NotUnderstood(null);
  }
  return port;
}

export function readText(value: Value): string {
  if (typeof value !== 'string') {
    throw new NotUnderstood(null);
  }
  return value;
}

export function callIfFunction(value: Value, values: readonly Value[]): void {
  if (isFunction(value)) {
    value.call(values, {});
  } else if (value !== undefined) {
    throw new NotUnderstood(null);
  }
}
