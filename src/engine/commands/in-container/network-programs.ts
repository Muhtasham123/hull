import { findPeer, lookUpName } from '../../behaviours/container-network';
import type { Peer } from '../../behaviours/container-network';
import { runsDefaultCommand } from '../../behaviours/main-process';
import { answerRequest } from '../../behaviours/web-server';
import type { HttpAnswer, HttpRequest } from '../../behaviours/web-server';
import type { Container, Image } from '../../types/machine';
import type { MachineEvent } from '../../types/events';
import { readCurlUrl } from '../host/curl';
import { planShellResult, ShellOutput } from '../shell-output';
import { toolsOf } from './container-process';
import { planIputilsPing } from './iputils-ping';
import type { ProgramContext, ProgramPlan } from './programs';

/*
 * BusyBox ping, nslookup and wget inside a container, which reach the container itself
 * or another one on a shared network. Texts from docs/real-output/13-inside-containers.md
 * and, for localhost, 05-shells.md. Times that change on every run are the recorded ones.
 */

/** BusyBox ping's times in microseconds: to itself, then to another container (the first packet waits for ARP). */
const PING_SELF_MICROSECONDS = [455, 134];
const PING_PEER_MICROSECONDS = [10_422, 129];
/** BusyBox ping waits a second between packets. */
const PING_INTERVAL_MS = 1000;
/** Docker's DNS server, as nslookup names it on a user network. */
const DOCKER_DNS = '127.0.0.11';
const HTTP_PORT = 80;
/** The User-Agent of BusyBox wget, as nginx logged it. */
const WGET_AGENT = 'Wget';

export function planPing(words: readonly string[], context: ProgramContext): ProgramPlan {
  if (toolsOf(context.machine, context.container) === 'gnu') {
    return planIputilsPing(words, context);
  }
  const [flag, countText, host] = words;
  const count = Number(countText);
  // Without "-c", ping runs until Ctrl+C. Only the recorded counts have recorded times.
  if (words.length !== 3 || flag !== '-c' || host === undefined || (count !== 1 && count !== 2)) {
    return { kind: 'unsupported', what: ['ping', ...words].join(' ') };
  }
  const peer = findPeer(context.machine, context.container, host);
  const events = lookupEvents(context, host);
  if (peer.kind === 'unsupported') {
    return { kind: 'unsupported', what: peer.what };
  }
  const output = new ShellOutput();
  if (peer.kind === 'unknown') {
    output.error(`ping: bad address '${host}'`);
    return ran(context, output, 1, events, 0);
  }
  const isSelf = peer.container.id === context.container.id;
  const times = (isSelf ? PING_SELF_MICROSECONDS : PING_PEER_MICROSECONDS).slice(0, count);
  const lines = [`PING ${host} (${peer.address}): 56 data bytes`];
  for (const [sequence, microseconds] of times.entries()) {
    lines.push(
      `64 bytes from ${peer.address}: seq=${String(sequence)} ttl=64 time=${formatMilliseconds(microseconds)} ms`,
    );
  }
  const total = times.reduce((sum, each) => sum + each, 0);
  lines.push(
    '',
    `--- ${host} ping statistics ---`,
    `${String(count)} packets transmitted, ${String(count)} packets received, 0% packet loss`,
    `round-trip min/avg/max = ${formatMilliseconds(Math.min(...times))}/${formatMilliseconds(Math.floor(total / count))}/${formatMilliseconds(Math.max(...times))} ms`,
  );
  output.out(`${lines.join('\n')}\n`);
  events.push(...packetEvents(context.container, peer.container, 'ping'));
  return ran(context, output, 0, events, (count - 1) * PING_INTERVAL_MS);
}

/** "0.455", the way BusyBox prints microseconds as milliseconds. */
function formatMilliseconds(microseconds: number): string {
  return `${String(Math.floor(microseconds / 1000))}.${String(microseconds % 1000).padStart(3, '0')}`;
}

export function planNslookup(words: readonly string[], context: ProgramContext): ProgramPlan {
  const [name] = words;
  if (words.length !== 1 || name === undefined || name.startsWith('-')) {
    return { kind: 'unsupported', what: ['nslookup', ...words].join(' ') };
  }
  // On the default bridge network the container asks the host's name servers.
  if (!hasUserNetwork(context)) {
    return { kind: 'unsupported', what: 'nslookup on the default bridge network' };
  }
  const peer = findPeer(context.machine, context.container, name);
  if (peer.kind === 'unsupported' || name === 'localhost') {
    return { kind: 'unsupported', what: `nslookup ${name}` };
  }
  const head = [`Server:\t\t${DOCKER_DNS}`, `Address:\t${DOCKER_DNS}:53`, ''];
  // nslookup asks for IPv4 and IPv6 at once; the order is the first recorded one.
  const answer =
    peer.kind === 'found'
      ? [
          'Non-authoritative answer:',
          '',
          'Non-authoritative answer:',
          `Name:\t${name}`,
          `Address: ${peer.address}`,
          '',
        ]
      : [
          `** server can't find ${name}: NXDOMAIN`,
          '',
          `** server can't find ${name}: NXDOMAIN`,
          '',
        ];
  const output = new ShellOutput();
  output.out(`${[...head, ...answer].join('\n')}\n`);
  return ran(context, output, peer.kind === 'found' ? 0 : 1, lookupEvents(context, name), 0);
}

function hasUserNetwork(context: ProgramContext): boolean {
  return context.container.endpoints.some(
    (endpoint) => context.machine.networks[endpoint.networkId]?.name !== 'bridge',
  );
}

/**
 * BusyBox wget. "-q" with "-O-" prints the page; without "-q" it draws a progress bar,
 * and without "-O-" it saves a file, which the simulator does not do yet.
 */
export function planWget(words: readonly string[], context: ProgramContext): ProgramPlan {
  const read = readWgetWords(words);
  if (read === null) {
    return { kind: 'unsupported', what: ['wget', ...words].join(' ') };
  }
  const target = readCurlUrl(read.url);
  if (target === null) {
    return { kind: 'unsupported', what: ['wget', ...words].join(' ') };
  }
  const peer = findPeer(context.machine, context.container, target.host);
  if (peer.kind !== 'found') {
    return { kind: 'unsupported', what: ['wget', ...words].join(' ') };
  }
  const output = new ShellOutput();
  if (!read.isQuiet) {
    output.error(`Connecting to ${target.host} (${peer.address}:${String(target.port)})`);
  }
  const answer = askServer(context, peer, target, WGET_AGENT);
  if (answer.kind === 'unsupported') {
    return answer;
  }
  if (answer.kind === 'refused') {
    output.error(`wget: can't connect to remote host (${peer.address}): Connection refused`);
    return ran(context, output, 1, [], 0);
  }
  const { http, events } = answer;
  if (http.status !== 200) {
    output.error(`wget: server returned error: ${http.headLines[0] ?? ''}`);
    return ran(context, output, 1, events, 0);
  }
  if (!read.isQuiet) {
    return { kind: 'unsupported', what: ['wget', ...words].join(' ') };
  }
  output.out(http.body);
  return ran(context, output, 0, events, 0);
}

function readWgetWords(words: readonly string[]): { url: string; isQuiet: boolean } | null {
  const flags = words.filter((word) => word.startsWith('-'));
  const urls = words.filter((word) => !word.startsWith('-'));
  const [url] = urls;
  if (urls.length !== 1 || url === undefined) {
    return null;
  }
  const joined = flags.join(' ');
  if (joined === '-qO-' || joined === '-q -O-') {
    return { url, isQuiet: true };
  }
  // A failed request prints the same without "-O-", before any file is written.
  return joined === '-O-' || joined === '' ? { url, isQuiet: false } : null;
}

type ServerAnswer =
  | { kind: 'answered'; http: HttpAnswer; events: MachineEvent[] }
  | { kind: 'refused' }
  | { kind: 'unsupported'; what: string };

/** Sends a request to a port of the peer. Only nginx on port 80 answers it. */
export function askServer(
  context: ProgramContext,
  peer: Extract<Peer, { kind: 'found' }>,
  target: { host: string; port: number; path: string },
  agent: string,
  method: HttpRequest['method'] = 'GET',
): ServerAnswer {
  const image = context.machine.images[peer.container.imageId];
  const { container } = peer;
  if (image === undefined) {
    return { kind: 'unsupported', what: `a request to ${container.imageReference}` };
  }
  const listener = findListener(container, image, target.port);
  if (listener === 'nothing') {
    return { kind: 'refused' };
  }
  if (listener !== 'web-server') {
    const port = String(target.port);
    return { kind: 'unsupported', what: `a request to ${container.imageReference}, port ${port}` };
  }
  const answered = answerRequest(peer.container, image, {
    method,
    path: target.path,
    host: target.host,
    clientAddress: peer.clientAddress,
    agent,
    atMs: context.nowMs,
  });
  if (answered.kind === 'unsupported') {
    return answered;
  }
  const { answer } = answered;
  const events: MachineEvent[] = [
    ...lookupEvents(context, target.host),
    ...packetEvents(context.container, peer.container, `${method} ${target.path}`),
    { type: 'container.logged', containerId: peer.container.id, lines: answer.logs },
  ];
  return { kind: 'answered', http: answer, events };
}

/** What answers on a port of the container. Without a server, the connection is refused. */
function findListener(
  container: Container,
  image: Image,
  port: number,
): 'web-server' | 'other-server' | 'nothing' {
  if (image.behaviourId === 'interactive-shell' || runsShellOrWaits(container, image)) {
    return 'nothing';
  }
  if (!runsDefaultCommand(container, image)) {
    return 'other-server';
  }
  if (image.behaviourId === 'web-server') {
    return port === HTTP_PORT ? 'web-server' : 'nothing';
  }
  return image.config.exposedPorts.includes(`${String(port)}/tcp`) ? 'other-server' : 'nothing';
}

/** "docker run -dit nginx bash" runs a shell instead of the image's server. */
function runsShellOrWaits(container: Container, image: Image): boolean {
  const [program = ''] = container.command.slice(image.config.entrypoint.length);
  return ['sh', 'bash', 'sleep', 'tail'].includes(program.split('/').pop() ?? '');
}

/** A lookup of Docker's DNS for a name; none for an address or localhost. */
export function lookupEvents(context: ProgramContext, host: string): MachineEvent[] {
  if (host === 'localhost' || /^[\d.]+$/.test(host)) {
    return [];
  }
  return [
    {
      type: 'trace.dns-lookup',
      containerId: context.container.id,
      name: host,
      answer: lookUpName(context.machine, context.container, host),
    },
  ];
}

export function packetEvents(from: Container, to: Container, label: string): MachineEvent[] {
  if (from.id === to.id) {
    return [];
  }
  return [
    {
      type: 'trace.packet',
      from: { kind: 'container', containerId: from.id },
      to: { kind: 'container', containerId: to.id },
      label,
      isDelivered: true,
    },
    {
      type: 'trace.packet',
      from: { kind: 'container', containerId: to.id },
      to: { kind: 'container', containerId: from.id },
      label: 'reply',
      isDelivered: true,
    },
  ];
}

export function ran(
  context: ProgramContext,
  output: ShellOutput,
  exitCode: number,
  events: MachineEvent[],
  runsForMs: number,
): ProgramPlan {
  const plan = planShellResult(context.machine, { output, exitCode, title: 'Run', events });
  return { kind: 'ran', plan, runsForMs };
}
