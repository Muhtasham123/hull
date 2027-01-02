import type { Answer, HttpRequest } from '../behaviours/web-server';
import type { AppServer, Container } from '../types/machine';
import type { AppResponse, ProgramSurroundings } from './app-program';
import { lengthInBytes } from './express-runtime';
import { runNodeProgram } from './node-runtime';
import { NotUnderstood } from './program-tree';
import { runPythonProgram } from './python-runtime';

/*
 * How a small web server of the student answers a request. The program is run again for every
 * request: it can keep nothing in between, so the answer is the same. The headers that Node.js
 * and Python add are recorded in docs/real-output/28-small-web-servers.md.
 */

const STATUS_TEXTS: Readonly<Record<number, string>> = {
  200: 'OK',
  201: 'Created',
  202: 'Accepted',
  301: 'Moved Permanently',
  302: 'Found',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  500: 'Internal Server Error',
  501: "Unsupported method ('HEAD')",
  503: 'Service Unavailable',
};

export function answerAppRequest(
  container: Container,
  server: AppServer,
  request: HttpRequest,
): Answer {
  const unsupported = {
    kind: 'unsupported' as const,
    what: `the page ${request.path} of ${server.path}`,
  };
  const response = askProgram(container, server, request);
  const statusText = STATUS_TEXTS[response?.status ?? 0];
  if (response === null || statusText === undefined) {
    return unsupported;
  }
  const headLines =
    server.program === 'node'
      ? nodeHead(response, statusText, request)
      : pythonHead(response, statusText, request, server);
  return {
    kind: 'answered',
    answer: {
      status: response.status,
      headLines,
      body: response.body,
      logs: response.printed.map((line) => ({ ...line, atMs: request.atMs })),
    },
  };
}

/** Null when the program does something that the simulator does not understand. */
function askProgram(
  container: Container,
  server: AppServer,
  { method, path, clientAddress, atMs }: HttpRequest,
): AppResponse | null {
  const { env, packages } = server;
  const surroundings: ProgramSurroundings = { env, packages, hostname: container.hostname };
  const result =
    server.program === 'node'
      ? runNodeProgram(server.source, surroundings)
      : runPythonProgram(
          server.source,
          surroundings,
          container.hasTty || (env['PYTHONUNBUFFERED'] ?? '') !== '',
        );
  if (result.kind !== 'ran' || result.server === null) {
    return null;
  }
  try {
    return result.server.answer({ method, path, clientAddress, atMs });
  } catch (error) {
    if (error instanceof NotUnderstood) {
      return null;
    }
    throw error;
  }
}

function nodeHead(response: AppResponse, statusText: string, request: HttpRequest): string[] {
  const given = response.headers.map(([name, value]) => `${name}: ${value}`);
  const names = new Set(response.headers.map(([name]) => name.toLowerCase()));
  const lines = [
    `HTTP/1.1 ${String(response.status)} ${statusText}`,
    ...given,
    `Date: ${httpDate(request.atMs)}`,
    'Connection: keep-alive',
    'Keep-Alive: timeout=5',
  ];
  // An answer to HEAD has no page, and the program did not say how long it would be.
  if (request.method === 'GET' && !names.has('content-length')) {
    lines.push(
      response.hasKnownLength
        ? `Content-Length: ${String(lengthInBytes(response.body))}`
        : 'Transfer-Encoding: chunked',
    );
  }
  return lines;
}

function pythonHead(
  response: AppResponse,
  statusText: string,
  request: HttpRequest,
  server: AppServer,
): string[] {
  return [
    `HTTP/1.0 ${String(response.status)} ${statusText}`,
    `Server: BaseHTTP/0.6 Python/${server.env['PYTHON_VERSION'] ?? ''}`,
    `Date: ${httpDate(request.atMs)}`,
    ...response.headers.map(([name, value]) => `${name}: ${value}`),
  ];
}

/** "Mon, 28 Dec 2026 20:48:07 GMT", the form HTTP headers use. */
function httpDate(atMs: number): string {
  return new Date(Math.floor(atMs / 1000) * 1000).toUTCString();
}
