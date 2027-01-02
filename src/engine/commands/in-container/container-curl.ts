import { findPeer } from '../../behaviours/container-network';
import type { HttpAnswer } from '../../behaviours/web-server';
import { curlVersionOf } from '../../catalogue/packages/packages';
import { formatCurlHelp } from '../host/curl-help';
import { curlResponseText, isCurlHelp, readCurlUrl, readCurlWords } from '../host/curl';
import type { CurlOptions, Target } from '../host/curl';
import { ShellOutput } from '../shell-output';
import { askServer, lookupEvents, ran } from './network-programs';
import type { ProgramContext, ProgramPlan } from './programs';

/*
 * curl inside a container: the one nginx:alpine comes with, or one that "apk add curl" or
 * "apt-get install curl" put there. Every image gets its own version, and they word their
 * errors and progress differently. Texts from docs/real-output/16-packages.md.
 */

const USAGE_ERROR = "curl: try 'curl --help' or 'curl --manual' for more information";
const USAGE_EXIT_CODE = 2;
const UNKNOWN_HOST_EXIT_CODE = 6;
const REFUSED_EXIT_CODE = 7;
/** The meter shortens larger numbers, which was not recorded. */
const LARGEST_PLAIN_NUMBER = 99_999;

interface CurlStyle {
  /** "Failed to connect to web:80" or "web port 80". */
  beforePort: string;
  refusedReason: string;
  unknownHostReason: string;
  meter: CurlMeter;
  /** Newer versions draw no meter when no data came. */
  drawsMeterOnFailure: boolean;
}

/** What curl draws about its progress when its output is not a terminal. */
interface CurlMeter {
  head: readonly string[];
  /** The last state of the line, with a recorded speed. */
  draw: (sent: { percent: number; total: number; received: number }) => string;
}

const OLD_METER: CurlMeter = {
  head: [
    '  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current',
    '                                 Dload  Upload   Total   Spent    Left  Speed',
  ],
  draw: ({ percent, total, received }) => {
    const [average, current] = received === 0 ? [0, 0] : [29_337, 29_866];
    const columns = [
      `${pad(percent, 3)} ${pad(total, 5)}`,
      `${pad(percent, 3)} ${pad(received, 5)}`,
      '  0     0',
      `${pad(average, 5)}      0`,
    ];
    return `${columns.join('  ')} --:--:-- --:--:-- --:--:-- ${pad(current, 5)}`;
  },
};

const NEW_METER: CurlMeter = {
  head: [
    '  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current',
    '                                 Dload  Upload  Total   Spent   Left   Speed',
  ],
  draw: ({ percent, total, received }) => {
    const speed = received === 0 ? 0 : 4500;
    const columns = [pad(percent, 3), pad(total, 6), pad(percent, 3), pad(received, 6)];
    return `${columns.join(' ')}   0      0 ${pad(speed, 6)}      0                              0`;
  },
};

function pad(value: number, width: number): string {
  return String(value).padStart(width);
}

const ALPINE_STYLE: CurlStyle = {
  beforePort: ':',
  refusedReason: 'Could not connect to server',
  unknownHostReason: ' (Domain name not found)',
  meter: NEW_METER,
  drawsMeterOnFailure: false,
};
const DEBIAN_STYLE: CurlStyle = {
  beforePort: ' port ',
  refusedReason: 'Could not connect to server',
  unknownHostReason: '',
  meter: OLD_METER,
  drawsMeterOnFailure: true,
};

const STYLES: Readonly<Record<string, CurlStyle>> = {
  '8.24.0': ALPINE_STYLE,
  '8.23.0': ALPINE_STYLE,
  '8.18.0': { ...DEBIAN_STYLE, meter: NEW_METER },
  '8.14.1': DEBIAN_STYLE,
  '8.5.0': { ...DEBIAN_STYLE, refusedReason: "Couldn't connect to server" },
};

export function planContainerCurl(words: readonly string[], context: ProgramContext): ProgramPlan {
  const unsupported: ProgramPlan = { kind: 'unsupported', what: ['curl', ...words].join(' ') };
  const versionLines = curlVersionOf(context.container);
  const version = versionLines?.[0]?.split(' ')[1] ?? '';
  const style = STYLES[version];
  if (versionLines === null || style === undefined) {
    return unsupported;
  }
  const output = new ShellOutput();
  const ownText = isCurlHelp(words)
    ? formatCurlHelp(version, context.terminalColumns)
    : versionTextOf(words, versionLines);
  if (ownText !== null) {
    output.out(`${ownText.join('\n')}\n`);
    return ran(context, output, 0, [], 0);
  }
  const read = readCurlWords(words);
  if (read === null || read.urls.length > 1) {
    return unsupported;
  }
  const [url] = read.urls;
  if (url === undefined) {
    output.error(USAGE_ERROR);
    return ran(context, output, USAGE_EXIT_CODE, [], 0);
  }
  const target = readCurlUrl(url);
  if (target === null) {
    return unsupported;
  }
  return planRequest({ context, options: read.options, target, version, style, unsupported });
}

function versionTextOf(
  words: readonly string[],
  versionLines: readonly string[],
): readonly string[] | null {
  return words.length === 1 && words[0] === '--version' ? versionLines : null;
}

interface CurlRequest {
  context: ProgramContext;
  options: CurlOptions;
  target: Target;
  version: string;
  style: CurlStyle;
  unsupported: ProgramPlan;
}

function planRequest(request: CurlRequest): ProgramPlan {
  const { context, options, target, version, unsupported } = request;
  const peer = findPeer(context.machine, context.container, target.host);
  if (peer.kind === 'unsupported') {
    return unsupported;
  }
  if (peer.kind === 'unknown') {
    const events = lookupEvents(context, target.host);
    return ran(context, unknownHostOutput(request), UNKNOWN_HOST_EXIT_CODE, events, 0);
  }
  const method = options.showsHeadOnly ? 'HEAD' : 'GET';
  const answer = askServer(context, peer, target, `curl/${version}`, method);
  if (answer.kind === 'unsupported') {
    return answer;
  }
  if (answer.kind === 'refused') {
    return ran(context, refusedOutput(request), REFUSED_EXIT_CODE, [], 0);
  }
  const output = answerOutput(request, answer.http);
  return output === null ? unsupported : ran(context, output, 0, answer.events, 0);
}

function drawsMeter({ context, options }: CurlRequest): boolean {
  return !options.isSilent && !context.isTerminal;
}

/** The meter goes to the error stream, the page to the output. */
function answerOutput(request: CurlRequest, http: HttpAnswer): ShellOutput | null {
  const { options, style } = request;
  const output = new ShellOutput();
  if (drawsMeter(request)) {
    const total = readContentLength(http);
    // The meter of "-I" and of large pages was not recorded.
    if (total === null || total > LARGEST_PLAIN_NUMBER || options.showsHeadOnly) {
      return null;
    }
    style.meter.head.forEach((line) => {
      output.error(line);
    });
    output.error(style.meter.draw({ percent: 100, total, received: total }));
  }
  output.out(curlResponseText(http, options));
  return output;
}

function readContentLength(http: HttpAnswer): number | null {
  const line = http.headLines.find((each) => each.startsWith('Content-Length: '));
  return line === undefined ? null : Number(line.replace('Content-Length: ', ''));
}

const NOTHING_CAME = { percent: 0, total: 0, received: 0 };

function refusedOutput(request: CurlRequest): ShellOutput {
  const { style, target } = request;
  const output = new ShellOutput();
  if (request.options.isSilent) {
    return output;
  }
  if (drawsMeter(request) && style.drawsMeterOnFailure) {
    [...style.meter.head, style.meter.draw(NOTHING_CAME)].forEach((line) => {
      output.error(line);
    });
  }
  output.error(
    `curl: (7) Failed to connect to ${target.host}${style.beforePort}${String(target.port)} after 0 ms: ${style.refusedReason}`,
  );
  return output;
}

function unknownHostOutput(request: CurlRequest): ShellOutput {
  const { style, target } = request;
  const output = new ShellOutput();
  if (request.options.isSilent) {
    return output;
  }
  const message = `curl: (6) Could not resolve host: ${target.host}${style.unknownHostReason}`;
  if (drawsMeter(request) && style.drawsMeterOnFailure) {
    style.meter.head.forEach((line) => {
      output.error(line);
    });
    // Here curl does not end the meter's line before its message.
    output.error(`${style.meter.draw(NOTHING_CAME)}${message}`);
    return output;
  }
  output.error(message);
  return output;
}
