import { needEngineData } from '../../data/engine-data';
import { findListener } from '../../behaviours/listening-ports';
import { answerRequest } from '../../behaviours/web-server';
import type { HttpAnswer, HttpRequest } from '../../behaviours/web-server';
import { findImageOf, findPortHolder } from '../../state/selectors';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { MachineEvent } from '../../types/events';
import type { Container, Machine, PublishedPort } from '../../types/machine';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

/*
 * "curl" on the student's computer, for a page of a container that publishes a port.
 * Messages and exit codes from docs/real-output/05-shells.md. Only "-s", "-I" and "-i"
 * are simulated. Without "-s", curl draws a progress meter on stderr when its output
 * is not the terminal, with speeds that change on every run, so that is not simulated.
 */

const USAGE_ERROR = "curl: try 'curl --help' or 'curl --manual' for more information";
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1']);
const HTTP_PORT = 80;
/** The curl of the simulated Ubuntu, from "curl --version" in 05-shells.md. */
const CURL_VERSION = '8.5.0';
const CURL_AGENT = `curl/${CURL_VERSION}`;

export interface CurlOptions {
  isSilent: boolean;
  showsHeadOnly: boolean;
  includesHead: boolean;
}

export interface Target {
  host: string;
  port: number;
  path: string;
}

export const curlCommand: ShellCommand = {
  name: 'curl',
  plan: (words, context) => (isCurlHelp(words) ? planHelp(context) : planCurl(words, context)),
};

function planCurl(words: readonly string[], context: ShellCommandContext): CommandPlan {
  const typed = ['curl', ...words].join(' ');
  const read = readCurlWords(words);
  if (read === null) {
    return planUnsupported(context.machine, typed);
  }
  const { options, urls } = read;
  if (urls.length === 0) {
    return finish(context, options, { error: USAGE_ERROR, exitCode: 2 });
  }
  const [url] = urls;
  const target = url === undefined || urls.length > 1 ? null : readCurlUrl(url);
  if (target === null || (!options.isSilent && !context.isTerminal)) {
    return planUnsupported(context.machine, typed);
  }
  if (!LOOPBACK_HOSTS.has(target.host)) {
    // A name with a dot could be on the internet, which the simulator does not have.
    if (target.host.includes('.') || target.host.includes(':')) {
      return planUnsupported(context.machine, typed);
    }
    return finish(context, options, {
      error: `curl: (6) Could not resolve host: ${target.host}`,
      exitCode: 6,
    });
  }
  const holder = findPortHolder(context.machine, '127.0.0.1', target.port, 'tcp');
  if (holder === null) {
    return finish(context, options, {
      error: `curl: (7) Failed to connect to ${target.host} port ${String(target.port)} after 0 ms: Couldn't connect to server`,
      exitCode: 7,
      narration: `Nothing on this computer waits on port ${String(target.port)}, so the request gets no further.`,
      // Nothing waits behind this port, so the request never leaves the computer.
      events: [
        {
          type: 'trace.packet',
          from: { kind: 'host' },
          to: { kind: 'host' },
          label: `port ${String(target.port)}`,
          isDelivered: false,
          throughPort: null,
        },
      ],
    });
  }
  return planRequest(context, options, target, holder, typed);
}

function planHelp({ machine, terminalColumns }: ShellCommandContext): CommandPlan {
  const { formatCurlHelp } = needEngineData('network-tools');
  const output = new ShellOutput();
  output.out(`${(formatCurlHelp(CURL_VERSION, terminalColumns) ?? []).join('\n')}\n`);
  return planShellResult(machine, { output, exitCode: 0, title: 'Print the help' });
}

/** True for "curl --help" and "curl -h" without a category. */
export function isCurlHelp(words: readonly string[]): boolean {
  return words.length === 1 && (words[0] === '--help' || words[0] === '-h');
}

/** The options and the URLs, or null for an option that is not simulated. */
export function readCurlWords(
  words: readonly string[],
): { options: CurlOptions; urls: string[] } | null {
  const options: CurlOptions = { isSilent: false, showsHeadOnly: false, includesHead: false };
  const urls: string[] = [];
  for (const word of words) {
    if (!word.startsWith('-')) {
      urls.push(word);
      continue;
    }
    const letters = readFlagLetters(word);
    if (letters === null) {
      return null;
    }
    for (const letter of letters) {
      if (letter === 's') {
        options.isSilent = true;
      } else if (letter === 'I') {
        options.showsHeadOnly = true;
      } else {
        options.includesHead = true;
      }
    }
  }
  return { options, urls };
}

/** "-sI" as ["s", "I"]; the long names too. Null for anything else. */
function readFlagLetters(word: string): string[] | null {
  const longNames: Readonly<Record<string, string>> = {
    '--silent': 's',
    '--head': 'I',
    '--include': 'i',
  };
  const long = longNames[word];
  if (long !== undefined) {
    return [long];
  }
  if (!/^-[sIi]+$/.test(word)) {
    return null;
  }
  return word.slice(1).split('');
}

/** "localhost:8080/page" or "http://localhost:8080/page"; null for what is not simulated. */
export function readCurlUrl(url: string): Target | null {
  const withoutScheme = url.startsWith('http://') ? url.slice('http://'.length) : url;
  if (withoutScheme.includes('://')) {
    return null;
  }
  const match = /^([^/:]+)(?::(\d+))?(\/.*)?$/.exec(withoutScheme);
  if (match === null) {
    return null;
  }
  const [, host = '', port, path] = match;
  return { host, port: port === undefined ? HTTP_PORT : Number(port), path: path ?? '/' };
}

function finish(
  context: ShellCommandContext,
  options: CurlOptions,
  failure: { error: string; exitCode: number; narration?: string; events?: MachineEvent[] },
): CommandPlan {
  const output = new ShellOutput();
  // "-s" hides curl's own error messages too.
  if (!options.isSilent) {
    output.error(failure.error);
  }
  return planShellResult(context.machine, {
    output,
    exitCode: failure.exitCode,
    title: 'Try to connect',
    narration: failure.narration ?? 'curl could not reach a web server there.',
    events: failure.events ?? [],
  });
}

function planRequest(
  context: ShellCommandContext,
  options: CurlOptions,
  target: Target,
  holder: Container,
  typed: string,
): CommandPlan {
  const { machine } = context;
  const image = findImageOf(machine, holder);
  const port = holder.ports.find((each) => each.hostPort === target.port);
  const gateway = gatewayOf(machine, holder);
  if (
    holder.status !== 'running' ||
    image === undefined ||
    port === undefined ||
    gateway === null
  ) {
    return planUnsupported(machine, typed);
  }
  const listener = findListener(holder, image, port.containerPort, 'outside');
  if (listener === 'nothing') {
    return finish(context, options, refusedInside(holder, port));
  }
  if (listener === 'other-server') {
    return planUnsupported(machine, typed);
  }
  const request: HttpRequest = {
    method: options.showsHeadOnly ? 'HEAD' : 'GET',
    path: target.path,
    host: target.port === HTTP_PORT ? target.host : `${target.host}:${String(target.port)}`,
    clientAddress: gateway,
    agent: CURL_AGENT,
    atMs: context.nowMs,
  };
  const answered = answerRequest(holder, image, request);
  if (answered.kind === 'unsupported') {
    return planUnsupported(machine, typed);
  }
  const { answer } = answered;
  const output = new ShellOutput();
  output.out(curlResponseText(answer, options));
  return planShellResult(machine, {
    output,
    exitCode: 0,
    title: `${request.method} ${request.path}`,
    narration: `The request goes to port ${String(target.port)} on this computer. Docker forwards it to port ${String(port.containerPort)} of ${holder.name}, and ${serverNameOf(holder)} answers.`,
    events: [
      {
        type: 'trace.packet',
        from: { kind: 'host' },
        to: { kind: 'container', containerId: holder.id },
        label: `${request.method} ${request.path} (port ${String(target.port)})`,
        isDelivered: true,
        throughPort: target.port,
      },
      {
        type: 'trace.packet',
        from: { kind: 'container', containerId: holder.id },
        to: { kind: 'host' },
        label: answer.headLines[0]?.replace(/^HTTP\/1\.[01] /, '') ?? '',
        isDelivered: true,
        throughPort: target.port,
      },
      // The order of section 7 of docs/08-simulator-spec.md: there, back, then the log.
      { type: 'container.logged', containerId: holder.id, lines: answer.logs },
    ],
  });
}

function serverNameOf({ server }: Container): string {
  return server === null ? 'nginx' : 'the program there';
}

/**
 * Docker takes the connection on the published port, finds nobody behind it and closes it.
 * Real curl then prints this line or "(52) Empty reply from server", depending on which
 * side is faster. Both are in docs/real-output/21-starts-loops-and-ports.md, this one more often.
 */
function refusedInside(holder: Container, port: PublishedPort) {
  const host = { kind: 'host' as const };
  const container = { kind: 'container' as const, containerId: holder.id };
  const packet = { type: 'trace.packet' as const, isDelivered: true, throughPort: port.hostPort };
  const inside = String(port.containerPort);
  return {
    error: 'curl: (56) Recv failure: Connection reset by peer',
    exitCode: 56,
    narration: `Docker forwards the request to port ${inside} of ${holder.name}, but ${
      holder.server?.port === port.containerPort
        ? 'the program there takes requests only from inside its own container (127.0.0.1)'
        : 'no program waits there'
    }.`,
    events: [
      { ...packet, from: host, to: container, label: `port ${String(port.hostPort)}` },
      { ...packet, from: container, to: host, label: 'refused' },
    ],
  };
}

export function curlResponseText(answer: HttpAnswer, options: CurlOptions): string {
  const head = `${answer.headLines.join('\n')}\n\n`;
  if (options.showsHeadOnly) {
    return head;
  }
  return options.includesHead ? `${head}${answer.body}` : answer.body;
}

/** Docker's proxy connects from the gateway of the container's network, such as 172.17.0.1. */
function gatewayOf(machine: Machine, container: Container): string | null {
  const [endpoint] = container.endpoints;
  const network = endpoint === undefined ? undefined : machine.networks[endpoint.networkId];
  return network?.gateway ?? null;
}
