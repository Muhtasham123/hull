import { findPeer } from '../../behaviours/container-network';
import { aptImageOf } from '../../catalogue/packages/packages';
import { ShellOutput } from '../shell-output';
import { lookupEvents, packetEvents, ran } from './network-programs';
import type { ProgramContext, ProgramPlan } from './programs';

/*
 * The ping of Debian and Ubuntu, from the package iputils-ping. It words its answers
 * differently from BusyBox. Texts from docs/real-output/16-packages.md; the times are
 * recorded examples.
 */

/** Without "-c", ping runs until Ctrl+C. Only these counts have recorded times. */
const RECORDED_COUNTS = new Set([1, 2]);
const USAGE_EXIT_CODE = 2;
/** The version of Ubuntu 24.04, which ends with 1 when it is given no address. */
const OLDER_VERSION = '20240117';
/** To itself, then to another container, whose first packet waits for its address. */
const SELF_MICROSECONDS = [70, 115];
const PEER_MICROSECONDS = [684, 116];
/** The second packet leaves after a second and a little more. */
const SELF_TIME_OF_TWO_MS = 1063;
const PEER_TIME_OF_TWO_MS = 1054;

export function planIputilsPing(words: readonly string[], context: ProgramContext): ProgramPlan {
  const output = new ShellOutput();
  const versionLines = aptImageOf(context.container)?.pingVersion ?? [];
  if (words.length === 0) {
    output.error('ping: usage error: Destination address required');
    const isOlder = versionLines[0]?.endsWith(OLDER_VERSION) === true;
    return ran(context, output, isOlder ? 1 : USAGE_EXIT_CODE, [], 0);
  }
  if (words.length === 1 && words[0] === '-V') {
    output.out(`${versionLines.join('\n')}\n`);
    return ran(context, output, 0, [], 0);
  }
  const [flag, countText, host] = words;
  const count = Number(countText);
  if (words.length !== 3 || host === undefined || flag !== '-c' || !RECORDED_COUNTS.has(count)) {
    return { kind: 'unsupported', what: ['ping', ...words].join(' ') };
  }
  return pingHost(host, count, context);
}

function pingHost(host: string, count: number, context: ProgramContext): ProgramPlan {
  const output = new ShellOutput();
  const peer = findPeer(context.machine, context.container, host);
  if (peer.kind === 'unsupported') {
    return { kind: 'unsupported', what: peer.what };
  }
  const events = lookupEvents(context, host);
  if (peer.kind === 'unknown') {
    output.error(`ping: ${host}: Name or service not known`);
    return ran(context, output, USAGE_EXIT_CODE, events, 0);
  }
  const isSelf = peer.container.id === context.container.id;
  const times = (isSelf ? SELF_MICROSECONDS : PEER_MICROSECONDS).slice(0, count);
  const from = describeSender(host, peer.address, context);
  const timeOfTwoMs = isSelf ? SELF_TIME_OF_TWO_MS : PEER_TIME_OF_TWO_MS;
  const totalMs = count === 1 ? 0 : timeOfTwoMs;
  const lines = [
    `PING ${host} (${peer.address}) 56(84) bytes of data.`,
    ...times.map(
      (time, index) =>
        `64 bytes from ${from}: icmp_seq=${String(index + 1)} ttl=64 time=${inMilliseconds(time)} ms`,
    ),
    '',
    `--- ${host} ping statistics ---`,
    `${String(count)} packets transmitted, ${String(count)} received, 0% packet loss, time ${String(totalMs)}ms`,
    `rtt min/avg/max/mdev = ${describeSpread(times)} ms`,
  ];
  output.out(`${lines.join('\n')}\n`);
  events.push(...packetEvents(context.container, peer.container, 'ping'));
  return ran(context, output, 0, events, totalMs);
}

/** Docker's DNS turns the address back into "web.appnet": the container and its network. */
function describeSender(host: string, address: string, context: ProgramContext): string {
  if (/^[\d.]+$/.test(host)) {
    return address;
  }
  if (host === 'localhost') {
    return `localhost (${address})`;
  }
  const { containers, networks } = context.machine;
  for (const container of Object.values(containers)) {
    const endpoint = container.endpoints.find((each) => each.ipAddress === address);
    if (endpoint !== undefined) {
      return `${container.name}.${networks[endpoint.networkId]?.name ?? ''} (${address})`;
    }
  }
  return `${host} (${address})`;
}

/** ping drops what is less than a microsecond. */
function inMilliseconds(microseconds: number): string {
  return (Math.floor(microseconds) / 1000).toFixed(3);
}

/** The least, the average, the most, and how far the times lie from the average. */
function describeSpread(times: readonly number[]): string {
  const average = times.reduce((sum, time) => sum + time, 0) / times.length;
  const squares = times.reduce((sum, time) => sum + (time - average) ** 2, 0) / times.length;
  return [Math.min(...times), average, Math.max(...times), Math.sqrt(squares)]
    .map(inMilliseconds)
    .join('/');
}
