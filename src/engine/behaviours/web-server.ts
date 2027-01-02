import { needEngineData } from '../data/engine-data';
import { containerFileView, lookUp } from '../files/file-view';
import type { Container, Image, LogLine } from '../types/machine';
import { formatNginxTime, NGINX_WORKER_PIDS, runsDefaultCommand } from './main-process';

/*
 * How nginx answers an HTTP request: the status, the headers, the page and the lines it
 * logs. Copied from "curl" against nginx:alpine and nginx in
 * docs/real-output/05-shells.md. nginx serves the files of
 * /usr/share/nginx/html, as the container sees them, so a page changed with
 * "docker exec" or "docker cp" is served changed.
 */

export interface HttpRequest {
  method: 'GET' | 'HEAD';
  /** The path of the URL, such as "/" or "/index.html". */
  path: string;
  /** The Host header curl sends: "localhost:8080", or only "localhost" for port 80. */
  host: string;
  /** Who nginx sees connecting: the gateway of the container's network. */
  clientAddress: string;
  /** The User-Agent nginx logs, such as "curl/8.5.0" or "Wget". */
  agent: string;
  atMs: number;
}

export interface HttpAnswer {
  status: number;
  /** The status line and the headers, without the empty line after them. */
  headLines: string[];
  /** What a GET returns, with its own newlines. */
  body: string;
  logs: LogLine[];
}

export type Answer =
  { kind: 'answered'; answer: HttpAnswer } | { kind: 'unsupported'; what: string };

const SITE_FOLDER = '/usr/share/nginx/html';
/** Each curl is a new connection; nginx numbers them, and the first worker takes them all. */
const SERVING_WORKER_PID = NGINX_WORKER_PIDS[0] ?? 0;
const ACCESS_LINE = /^\S+ - - \[/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The answer of the container's main process, or why the simulator cannot give it. */
export function answerRequest(container: Container, image: Image, request: HttpRequest): Answer {
  return container.server === null
    ? answerAsNginx(container, image, request)
    : needEngineData('app-programs').answer(container, container.server, request);
}

function answerAsNginx(container: Container, image: Image, request: HttpRequest): Answer {
  if (image.behaviourId !== 'web-server' || !runsDefaultCommand(container, image)) {
    return { kind: 'unsupported', what: `an HTTP request to ${container.imageReference}` };
  }
  if (!/^\/[A-Za-z0-9._/-]*$/.test(request.path)) {
    return { kind: 'unsupported', what: `the URL path ${request.path}` };
  }
  const version = image.config.env['NGINX_VERSION'] ?? '';
  const filePath = `${SITE_FOLDER}${request.path.endsWith('/') ? `${request.path}index.html` : request.path}`;
  const found = lookUp(containerFileView(container), filePath);
  if (found.kind === 'unknown') {
    return { kind: 'unsupported', what: `serving ${filePath}, which the simulator does not know` };
  }
  if (found.kind === 'missing') {
    return { kind: 'answered', answer: notFound(container, request, version, filePath) };
  }
  const { entry } = found;
  if (entry.kind !== 'file' || entry.content === null || !filePath.endsWith('.html')) {
    return { kind: 'unsupported', what: `serving ${filePath}` };
  }
  const modifiedSeconds = Math.floor(entry.modifiedAtMs / 1000);
  const headLines = [
    'HTTP/1.1 200 OK',
    `Server: nginx/${version}`,
    `Date: ${httpDate(request.atMs)}`,
    'Content-Type: text/html',
    `Content-Length: ${String(entry.sizeBytes)}`,
    `Last-Modified: ${httpDate(modifiedSeconds * 1000)}`,
    'Connection: keep-alive',
    `ETag: "${modifiedSeconds.toString(16)}-${entry.sizeBytes.toString(16)}"`,
    'Accept-Ranges: bytes',
  ];
  const sentBytes = request.method === 'GET' ? entry.sizeBytes : 0;
  return {
    kind: 'answered',
    answer: {
      status: 200,
      headLines,
      body: entry.content,
      logs: [accessLine(request, 200, sentBytes)],
    },
  };
}

/** nginx's own page for a missing file, which it also logs as an error first. */
function notFound(
  container: Container,
  request: HttpRequest,
  version: string,
  filePath: string,
): HttpAnswer {
  const pageLines = [
    '<html>',
    '<head><title>404 Not Found</title></head>',
    '<body>',
    '<center><h1>404 Not Found</h1></center>',
    `<hr><center>nginx/${version}</center>`,
    '</body>',
    '</html>',
  ];
  // nginx ends each line of this page with "\r\n", which Content-Length counts.
  const pageBytes = pageLines.reduce((total, line) => total + line.length + 2, 0);
  const worker = `${String(SERVING_WORKER_PID)}#${String(SERVING_WORKER_PID)}`;
  const connection = connectionsSinceStart(container) + 1;
  const error =
    `${formatNginxTime(request.atMs)} [error] ${worker}: *${String(connection)} open() "${filePath}" failed (2: No such file or directory), ` +
    `client: ${request.clientAddress}, server: localhost, request: "${request.method} ${request.path} HTTP/1.1", host: "${request.host}"`;
  return {
    status: 404,
    headLines: [
      'HTTP/1.1 404 Not Found',
      `Server: nginx/${version}`,
      `Date: ${httpDate(request.atMs)}`,
      'Content-Type: text/html',
      `Content-Length: ${String(pageBytes)}`,
      'Connection: keep-alive',
    ],
    body: `${pageLines.join('\n')}\n`,
    logs: [
      { atMs: request.atMs, stream: 'stderr', text: error },
      accessLine(request, 404, request.method === 'GET' ? pageBytes : 0),
    ],
  };
}

/** How many requests nginx logged since it last started. */
function connectionsSinceStart(container: Container): number {
  let count = 0;
  for (const line of container.logs) {
    if (line.text.includes('start worker processes')) {
      count = 0;
    } else if (ACCESS_LINE.test(line.text)) {
      count += 1;
    }
  }
  return count;
}

function accessLine(request: HttpRequest, status: number, sentBytes: number): LogLine {
  const text =
    `${request.clientAddress} - - [${accessTime(request.atMs)}] "${request.method} ${request.path} HTTP/1.1" ` +
    `${String(status)} ${String(sentBytes)} "-" "${request.agent}" "-"`;
  return { atMs: request.atMs, stream: 'stdout', text };
}

/** "28/Dec/2026:20:48:05 +0000", the time in nginx's access log. */
function accessTime(atMs: number): string {
  const date = new Date(atMs);
  const pad = (value: number) => String(value).padStart(2, '0');
  return (
    `${pad(date.getUTCDate())}/${MONTHS[date.getUTCMonth()] ?? ''}/${String(date.getUTCFullYear())}:` +
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())} +0000`
  );
}

/** "Mon, 28 Dec 2026 20:48:07 GMT", the form HTTP headers use. */
function httpDate(atMs: number): string {
  return new Date(Math.floor(atMs / 1000) * 1000).toUTCString();
}
