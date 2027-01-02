import { MissingModule, ProgramRecorder, readPort, readText, recordProgram } from './app-program';
import type {
  AppRequest,
  AppResponse,
  PrintedLine,
  ProgramResult,
  ProgramSurroundings,
} from './app-program';
import {
  createFunction,
  createRecord,
  isFunction,
  isRecord,
  isTrue,
  ProgramExit,
  runProgram,
} from './evaluate';
import type { LanguageRules, RecordValue, Value } from './evaluate';
import { NotUnderstood } from './program-tree';
import { readPython } from './read-python';

/*
 * The part of Python that the simulator knows: print, os.environ, sys.exit, and a web server
 * of "http.server" whose handler answers GET.
 */

const PYTHON_RULES: LanguageRules = {
  toText: describeValue,
  joinsNumbersToTexts: false,
  setsInnermost: true,
};

/** Marks the class every handler is built on. */
const HANDLER_BASE = '__handler_base__';
/** Modules that come with Python and that do nothing on their own in these programs. */
const KNOWN_MODULES = ['os', 'sys', 'http', 'http.server', 'socket'];
const PACKAGES = ['flask', 'requests', 'django', 'fastapi', 'numpy'];

export function runPythonProgram(
  source: string,
  surroundings: ProgramSurroundings,
  /** With a terminal, or with PYTHONUNBUFFERED, every line is written at once. */
  isUnbuffered: boolean,
): ProgramResult {
  const recorder = new PythonRecorder(isUnbuffered);
  const result = recordProgram(recorder, () => {
    runProgram(readPython(source), createGlobals(recorder, surroundings), PYTHON_RULES);
  });
  // A program that ends writes the lines it still kept. One that waits for requests does not.
  if (result.kind === 'ran' && result.server === null) {
    result.printed.push(...recorder.takeKept());
  }
  return result;
}

/**
 * Python keeps printed lines until it has many of them or ends, unless "flush=True" sends them
 * off. So the last lines before a server starts waiting may never show in "docker logs".
 */
class PythonRecorder extends ProgramRecorder {
  private kept: PrintedLine[] = [];

  constructor(private readonly isUnbuffered: boolean) {
    super();
  }

  printLine(stream: PrintedLine['stream'], text: string, isSent: boolean): void {
    // What goes to stderr is never kept, and it does not send the kept lines off either.
    if (stream === 'stderr') {
      this.print(stream, text);
      return;
    }
    this.kept.push(...text.split('\n').map((line) => ({ stream, text: line })));
    if (isSent || this.isUnbuffered) {
      this.printed.push(...this.takeKept());
    }
  }

  takeKept(): PrintedLine[] {
    const taken = this.kept;
    this.kept = [];
    return taken;
  }
}

function createGlobals(
  recorder: PythonRecorder,
  surroundings: ProgramSurroundings,
): Record<string, Value> {
  return {
    __name__: '__main__',
    print: createFunction((values, named) => {
      const isError = named['file'] === STDERR;
      recorder.printLine(
        isError ? 'stderr' : 'stdout',
        values.map(describeValue).join(' '),
        isTrue(named['flush']),
      );
      return null;
    }),
    str: createFunction(([value]) => describeValue(value)),
    int: createFunction(([value]) => {
      if (typeof value === 'string' && /^\d+$/.test(value)) {
        return Number(value);
      }
      return typeof value === 'number' ? Math.trunc(value) : throwNotUnderstood();
    }),
    __import__: createFunction(([path]) => importModule(readText(path), recorder, surroundings)),
  };
}

const STDERR = createRecord({});

function throwNotUnderstood(): never {
  throw new NotUnderstood(null);
}

function describeValue(value: Value): string {
  if (typeof value === 'object' && value !== null) {
    return throwNotUnderstood();
  }
  if (typeof value === 'boolean') {
    return value ? 'True' : 'False';
  }
  return value === null || value === undefined ? 'None' : String(value);
}

function importModule(
  path: string,
  recorder: PythonRecorder,
  surroundings: ProgramSurroundings,
): Value {
  if (!KNOWN_MODULES.includes(path)) {
    // An installed package would work in real life, so only a missing one is an error.
    if (PACKAGES.includes(path) && !surroundings.packages.includes(path)) {
      throw new MissingModule(path);
    }
    return throwNotUnderstood();
  }
  switch (path) {
    case 'os':
      return createOsModule(surroundings);
    case 'socket':
      return createRecord({ gethostname: createFunction(() => surroundings.hostname) });
    case 'sys':
      return createRecord({
        stderr: STDERR,
        exit: createFunction(([code]) => {
          throw new ProgramExit(typeof code === 'number' ? code : 0);
        }),
      });
    case 'http.server':
      return createServerModule(recorder);
    default:
      return createRecord({ server: createServerModule(recorder) });
  }
}

function createOsModule({ env }: ProgramSurroundings): Value {
  const read = createFunction(([name, fallback]) => env[readText(name)] ?? fallback ?? null);
  const environ = createRecord({ ...env, get: read });
  return createRecord({ environ, getenv: read });
}

function createServerModule(recorder: PythonRecorder): Value {
  const createServer = createFunction(([address, handler]) => {
    if (!isList(address) || !isRecord(handler)) {
      return throwNotUnderstood();
    }
    const [host, port] = address.items;
    return createRecord({
      serve_forever: createFunction(() => {
        recorder.startServer({
          port: readPort(port),
          isOnlyLocal: host === '127.0.0.1' || host === 'localhost',
          answer: (request) => answerWith(handler, request, recorder),
        });
        return null;
      }),
    });
  });
  return createRecord({
    BaseHTTPRequestHandler: createRecord({ [HANDLER_BASE]: true }),
    HTTPServer: createServer,
    ThreadingHTTPServer: createServer,
  });
}

function isList(value: Value): value is Extract<Value, { kind: 'list' }> {
  return typeof value === 'object' && value !== null && value.kind === 'list';
}

const OK = 200;

/** Runs "do_GET(self)" once. */
function answerWith(
  handler: RecordValue,
  request: AppRequest,
  recorder: PythonRecorder,
): AppResponse {
  const base = handler.members.get('__base__');
  const method = handler.members.get(`do_${request.method}`);
  if (!isRecord(base) || !base.members.has(HANDLER_BASE)) {
    return throwNotUnderstood();
  }
  if (!isFunction(method)) {
    return unsupportedMethod(request);
  }
  let status: number | null = null;
  let body = '';
  const headers: [string, string][] = [];
  const self = createRecord({
    path: request.path,
    command: request.method,
    send_response: createFunction(([code]) => {
      status = typeof code === 'number' ? code : OK;
      recorder.print('stderr', accessLine(request, status));
      return null;
    }),
    send_header: createFunction(([name, value]) => {
      headers.push([readText(name), describeValue(value)]);
      return null;
    }),
    end_headers: createFunction(() => null),
    wfile: createRecord({
      write: createFunction(([text]) => {
        body += readText(text);
        return null;
      }),
    }),
  });
  method.call([self], {});
  // Without "send_response", the client would get an answer it cannot read.
  return status === null
    ? throwNotUnderstood()
    : { status, headers, body, hasKnownLength: false, printed: recorder.takePrinted() };
}

const NOT_IMPLEMENTED = 501;

/** A handler with only "do_GET" refuses "curl -I". The page is not sent for HEAD. */
function unsupportedMethod(request: AppRequest): AppResponse {
  if (request.method !== 'HEAD') {
    return throwNotUnderstood();
  }
  const texts = [
    `${logStart(request)} code 501, message Unsupported method ('HEAD')`,
    accessLine(request, NOT_IMPLEMENTED),
  ];
  return {
    status: NOT_IMPLEMENTED,
    headers: [
      ['Connection', 'close'],
      ['Content-Type', 'text/html;charset=utf-8'],
      ['Content-Length', HEAD_ERROR_BYTES],
    ],
    body: '',
    hasKnownLength: false,
    printed: texts.map((text) => ({ stream: 'stderr', text })),
  };
}

/** How long Python's page about "HEAD" would be. */
const HEAD_ERROR_BYTES = '482';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '172.17.0.1 - - [02/Jan/2027 01:37:17] "GET / HTTP/1.1" 200 -' */
function accessLine(request: AppRequest, status: number): string {
  return `${logStart(request)} "${request.method} ${request.path} HTTP/1.1" ${String(status)} -`;
}

function logStart({ clientAddress, atMs }: AppRequest): string {
  const date = new Date(atMs);
  const pad = (value: number) => String(value).padStart(2, '0');
  const day = `${pad(date.getUTCDate())}/${MONTHS[date.getUTCMonth()] ?? ''}/${String(date.getUTCFullYear())}`;
  const time = [date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds()].map(pad).join(':');
  return `${clientAddress} - - [${day} ${time}]`;
}
