import {
  callIfFunction,
  MissingModule,
  ProgramRecorder,
  readPort,
  readText,
  recordProgram,
} from './app-program';
import type { AppRequest, AppResponse, ProgramResult, ProgramSurroundings } from './app-program';
import {
  createFunction,
  createRecord,
  isFunction,
  isRecord,
  MAY_LACK_MEMBERS,
  ProgramExit,
  runProgram,
} from './evaluate';
import type { FunctionValue, LanguageRules, Value } from './evaluate';
import { createExpressApp } from './express-runtime';
import { NotUnderstood } from './program-tree';
import { readJavaScript } from './read-javascript';

/*
 * The part of Node.js that the simulator knows: console, process.env, process.exit, a web
 * server of "http", the host name of "os", and "express" when it is installed.
 */

const NODE_RULES: LanguageRules = {
  toText: String,
  joinsNumbersToTexts: true,
  setsInnermost: false,
};

const LOCAL_ADDRESSES = ['127.0.0.1', 'localhost'];
const OK = 200;

export function runNodeProgram(source: string, surroundings: ProgramSurroundings): ProgramResult {
  const recorder = new ProgramRecorder();
  return recordProgram(recorder, () => {
    runProgram(readJavaScript(source), createGlobals(recorder, surroundings), NODE_RULES);
  });
}

function createGlobals(
  recorder: ProgramRecorder,
  surroundings: ProgramSurroundings,
): Record<string, Value> {
  const printTo = (stream: 'stdout' | 'stderr') =>
    createFunction((values) => {
      recorder.print(stream, values.map(describeValue).join(' '));
      return undefined;
    });
  return {
    console: createRecord({
      log: printTo('stdout'),
      info: printTo('stdout'),
      error: printTo('stderr'),
      warn: printTo('stderr'),
    }),
    process: createRecord({
      env: createRecord({ ...surroundings.env, [MAY_LACK_MEMBERS]: true }),
      exit: createFunction(([code]) => {
        throw new ProgramExit(typeof code === 'number' ? code : 0);
      }),
      version: `v${surroundings.env['NODE_VERSION'] ?? ''}`,
    }),
    JSON: createRecord({ stringify: createFunction(([value]) => toJson(value)) }),
    String: createFunction(([value]) => describeValue(value)),
    Number: createFunction(([value]) => toNumber(value)),
    parseInt: createFunction(([value]) => toNumber(value)),
    require: createFunction(([name]) => loadModule(readText(name), recorder, surroundings)),
  };
}

function toNumber(value: Value): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new NotUnderstood(null);
  }
  return Number(value);
}

/** As console.log shows simple values. Lists and objects have a form of their own. */
function describeValue(value: Value): string {
  if (typeof value === 'object' && value !== null) {
    throw new NotUnderstood(null);
  }
  return String(value);
}

export function toJson(value: Value): string {
  if (typeof value !== 'object' || value === null) {
    return value === undefined ? throwNotUnderstood() : JSON.stringify(value);
  }
  switch (value.kind) {
    case 'list':
      return `[${value.items.map(toJson).join(',')}]`;
    case 'record': {
      const entries = [...value.members].filter(([, member]) => member !== undefined);
      return `{${entries.map(([name, member]) => `${JSON.stringify(name)}:${toJson(member)}`).join(',')}}`;
    }
    case 'function':
      return throwNotUnderstood();
  }
}

function throwNotUnderstood(): never {
  throw new NotUnderstood(null);
}

function loadModule(
  typedName: string,
  recorder: ProgramRecorder,
  surroundings: ProgramSurroundings,
): Value {
  const name = typedName.replace(/^node:/, '');
  switch (name) {
    case 'http':
      return createRecord({
        createServer: createFunction(([handler]) => createHttpServer(handler, recorder)),
      });
    case 'os':
      return createRecord({ hostname: createFunction(() => surroundings.hostname) });
    case 'express':
      if (surroundings.packages.includes('express')) {
        return createFunction(() => createExpressApp(recorder));
      }
      throw new MissingModule(name);
    default:
      // A file of the student or another module of Node.js may well exist.
      throw new NotUnderstood(null);
  }
}

function createHttpServer(handler: Value, recorder: ProgramRecorder): Value {
  if (!isFunction(handler)) {
    return throwNotUnderstood();
  }
  return createRecord({
    listen: createFunction((values) => {
      listen(recorder, values, (request) => answerWith(handler, request, recorder));
      return undefined;
    }),
  });
}

/** "listen(3000)", "listen(3000, () => ...)" and "listen(3000, '0.0.0.0', () => ...)". */
export function listen(
  recorder: ProgramRecorder,
  [port, ...others]: readonly Value[],
  answer: (request: AppRequest) => AppResponse,
): void {
  const address = typeof others[0] === 'string' ? others.shift() : undefined;
  recorder.startServer({
    port: readPort(port),
    isOnlyLocal: typeof address === 'string' && LOCAL_ADDRESSES.includes(address),
    answer,
  });
  callIfFunction(others[0], []);
}

/** Runs "(request, response) => { ... }" once. */
function answerWith(
  handler: FunctionValue,
  request: AppRequest,
  recorder: ProgramRecorder,
): AppResponse {
  const headers: [string, string][] = [];
  let body = '';
  let hasEnded = false;
  let hasKnownLength = true;
  const setHeader = (name: string, value: Value) => {
    headers.push([name, describeValue(value)]);
  };
  const response = createRecord({ statusCode: OK });
  const write = ([text]: readonly Value[]) => {
    body += text === undefined ? '' : readText(text);
    return undefined;
  };
  response.members
    .set(
      'write',
      createFunction((values) => {
        hasKnownLength = false;
        return write(values);
      }),
    )
    .set(
      'end',
      createFunction((values) => {
        hasEnded = true;
        return write(values);
      }),
    )
    .set(
      'setHeader',
      createFunction(([name, value]) => {
        setHeader(readText(name), value);
        return undefined;
      }),
    )
    .set(
      'writeHead',
      createFunction(([status, given]) => {
        hasKnownLength = false;
        response.members.set('statusCode', status);
        for (const [name, value] of isRecord(given) ? given.members : []) {
          setHeader(name, value);
        }
        return response;
      }),
    );
  handler.call([createRecord({ method: request.method, url: request.path }), response], {});
  const status = response.members.get('statusCode');
  // Without "end", the client would wait for the rest of the answer for ever.
  if (!hasEnded || typeof status !== 'number') {
    throw new NotUnderstood(null);
  }
  return { status, headers, body, hasKnownLength, printed: recorder.takePrinted() };
}
