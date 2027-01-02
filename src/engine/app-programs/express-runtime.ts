import { readText } from './app-program';
import type { AppRequest, AppResponse, ProgramRecorder } from './app-program';
import { createFunction, createRecord, isFunction } from './evaluate';
import type { FunctionValue, Value } from './evaluate';
import { listen, toJson } from './node-runtime';
import { NotUnderstood } from './program-tree';
import { sha1InBase64 } from './sha1';

/*
 * The part of Express that the simulator knows: app.get(path, handler), res.send, res.json,
 * res.status and app.listen. Recorded with Express 5 in docs/real-output/28-small-web-servers.md.
 */

const OK = 200;
const NOT_FOUND = 404;

interface Route {
  path: string;
  handler: FunctionValue;
}

export function createExpressApp(recorder: ProgramRecorder): Value {
  const routes: Route[] = [];
  return createRecord({
    get: createFunction(([path, handler, ...others]) => {
      if (!isFunction(handler) || others.length > 0) {
        throw new NotUnderstood(null);
      }
      routes.push({ path: readPlainPath(path), handler });
      return undefined;
    }),
    listen: createFunction((values) => {
      listen(recorder, values, (request) => answerRoute(routes, request, recorder));
      return undefined;
    }),
  });
}

/** "/users/:id" and patterns are not simulated. */
function readPlainPath(path: Value): string {
  const text = readText(path);
  if (!/^\/[\w./-]*$/.test(text)) {
    throw new NotUnderstood(null);
  }
  return text;
}

function answerRoute(
  routes: readonly Route[],
  request: AppRequest,
  recorder: ProgramRecorder,
): AppResponse {
  const route = routes.find(({ path }) => path === request.path);
  return route === undefined ? notFoundPage(request) : answerWith(route.handler, request, recorder);
}

function answerWith(
  handler: FunctionValue,
  request: AppRequest,
  recorder: ProgramRecorder,
): AppResponse {
  let status = OK;
  let sent: { type: string; body: string } | null = null;
  const response = createRecord({});
  const sendJson = (value: Value) => {
    sent = { type: 'application/json; charset=utf-8', body: toJson(value) };
    return undefined;
  };
  response.members
    .set(
      'status',
      createFunction(([code]) => {
        status = typeof code === 'number' ? code : status;
        return response;
      }),
    )
    .set(
      'send',
      createFunction(([value]) => {
        if (typeof value !== 'string') {
          return sendJson(value);
        }
        sent = { type: 'text/html; charset=utf-8', body: value };
        return undefined;
      }),
    )
    .set(
      'json',
      createFunction(([value]) => sendJson(value)),
    );
  handler.call(
    [createRecord({ method: request.method, url: request.path, path: request.path }), response],
    {},
  );
  return createResponse(status, sent ?? noAnswer(), recorder);
}

/** A handler that never answers would keep the client waiting. */
function noAnswer(): never {
  throw new NotUnderstood(null);
}

function createResponse(
  status: number,
  { type, body }: { type: string; body: string },
  recorder: ProgramRecorder,
): AppResponse {
  return {
    status,
    headers: [
      ['X-Powered-By', 'Express'],
      ['Content-Type', type],
      ['Content-Length', String(lengthInBytes(body))],
      ['ETag', createTag(body)],
    ],
    body,
    hasKnownLength: true,
    printed: recorder.takePrinted(),
  };
}

export function lengthInBytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

const TAG_LENGTH = 27;
const HEX = 16;

/** The ETag header: the length, and the start of the SHA-1 of the page. */
function createTag(body: string): string {
  return `W/"${lengthInBytes(body).toString(HEX)}-${sha1InBase64(body).slice(0, TAG_LENGTH)}"`;
}

function notFoundPage({ method, path }: AppRequest): AppResponse {
  const body = [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<title>Error</title>',
    '</head>',
    '<body>',
    `<pre>Cannot ${method} ${path}</pre>`,
    '</body>',
    '</html>',
    '',
  ].join('\n');
  return {
    status: NOT_FOUND,
    headers: [
      ['X-Powered-By', 'Express'],
      ['Content-Security-Policy', "default-src 'none'"],
      ['X-Content-Type-Options', 'nosniff'],
      ['Content-Type', 'text/html; charset=utf-8'],
      ['Content-Length', String(lengthInBytes(body))],
    ],
    body,
    hasKnownLength: true,
    printed: [],
  };
}
