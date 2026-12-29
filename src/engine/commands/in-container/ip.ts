import { macAddressOf, prefixLengthOf } from '../../behaviours/container-network';
import { formatIpAddress, parseIpAddress, readSubnetRange } from '../../state/ip-addresses';
import type { Container, Machine } from '../../types/machine';
import { planShellResult, ShellOutput } from '../shell-output';
import { busyBoxBuildOf } from './busybox-builds';
import type { ProgramContext, ProgramPlan } from './programs';

/*
 * BusyBox's "ip" inside a container, copied from
 * docs/real-output/15-processes-and-addresses.md. It shows addresses, links and routes.
 * The simulated host has no IPv6, so the "inet6" lines of the recordings are left out.
 */

interface Link {
  index: number;
  name: string;
  /** The name with the host's end of the cable, such as "eth0@if10". */
  fullName: string;
  description: string;
  hardwareLine: string;
  /** Null for a link without an address. */
  address: { text: string; broadcast: string | null; subnet: string | null; ip: string } | null;
  gateway: string | null;
}

/** The host's ends of the cables were numbered 10 for the address .2, 11 for .3, and so on. */
const HOST_LINK_OFFSET = 8;
/** The second network's end, eth1, was 7 further on. */
const NEXT_NETWORK_OFFSET = 7;
const OCTET_COUNT = 256;

/** Objects "ip" knows and the simulator does not show. */
const KNOWN_OBJECTS = new Set(['n', 'neigh', 'rule', 'ru', 'tunnel', 't']);
const LIFETIME = 'valid_lft forever preferred_lft forever';

type Request =
  | { kind: 'address' | 'link'; device: string | null; isShort: boolean; isIpv4Only: boolean }
  | { kind: 'route' };

export function planIp(words: readonly string[], context: ProgramContext): ProgramPlan {
  const typed = ['ip', ...words].join(' ');
  const [first] = words;
  if (
    first === undefined ||
    first === '--help' ||
    !(first.startsWith('-') || first in OBJECTS || KNOWN_OBJECTS.has(first))
  ) {
    return planUsage(typed, first === '--help' ? 0 : 1, context);
  }
  const request = readRequest(words);
  const links = listLinks(context);
  if (request === null || links === null) {
    return { kind: 'unsupported', what: `${typed} inside a container` };
  }
  const output = new ShellOutput();
  if (request.kind === 'route') {
    output.out(asText(routeLines(links)));
    return ran(context, output, 0);
  }
  const { device } = request;
  const chosen = links.filter((link) => device === null || link.name === device);
  if (chosen.length === 0) {
    output.error(`ip: can't find device '${device ?? ''}'`);
    return ran(context, output, 1);
  }
  output.out(asText(chosen.flatMap((link) => linkLines(link, request))));
  return ran(context, output, 0);
}

const OBJECTS: Readonly<Record<string, 'address' | 'link' | 'route'>> = {
  a: 'address',
  addr: 'address',
  address: 'address',
  l: 'link',
  link: 'link',
  r: 'route',
  route: 'route',
};

/** "[-4] [-o] addr|link|route [show] [[dev] NAME]". Null for what only root changes, and more. */
function readRequest(words: readonly string[]): Request | null {
  const options = words.filter((word) => word === '-4' || word === '-o');
  const [object = '', verb = 'show', ...rest] = words.slice(options.length);
  const kind = OBJECTS[object];
  const names = rest[0] === 'dev' ? rest.slice(1) : rest;
  if (kind === undefined || !['show', 's'].includes(verb) || names.length > 1) {
    return null;
  }
  return requestFor(kind, options, names[0] ?? null);
}

function requestFor(
  kind: 'address' | 'link' | 'route',
  options: readonly string[],
  device: string | null,
): Request | null {
  if (kind === 'address') {
    return { kind, device, isShort: options.includes('-o'), isIpv4Only: options.includes('-4') };
  }
  // Only "ip addr" was recorded with options, and "ip route" never with a device.
  if (options.length > 0 || (kind === 'route' && device !== null)) {
    return null;
  }
  return kind === 'route' ? { kind } : { kind, device, isShort: false, isIpv4Only: false };
}

function listLinks({ machine, container }: ProgramContext): Link[] | null {
  const build = busyBoxBuildOf(container);
  if (build === null) {
    return null;
  }
  const current = machine.containers[container.id] ?? container;
  const state = (name: string) => (build.isPlainBusyBox ? '' : ` state ${name}`);
  const loopback: Link = {
    index: 1,
    name: 'lo',
    fullName: 'lo',
    description: `<LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue${state('UNKNOWN')} qlen 1000`,
    hardwareLine: '    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00',
    address: { text: '127.0.0.1/8 scope host lo', broadcast: null, subnet: null, ip: '127.0.0.1' },
    gateway: null,
  };
  const cables = listCables(machine, current, state('UP'));
  return cables === null ? null : [loopback, ...cables];
}

/** One link for each network. Null on the host's own network, whose links are the host's. */
function listCables(machine: Machine, container: Container, state: string): Link[] | null {
  const cables: Link[] = [];
  for (const { networkId, ipAddress } of container.endpoints) {
    const network = machine.networks[networkId];
    if (network === undefined || network.driver === 'host') {
      return null;
    }
    if (network.subnet === null) {
      continue;
    }
    const position = cables.length;
    const name = `eth${String(position)}`;
    const hostEnd =
      ((parseIpAddress(ipAddress) ?? 0) % OCTET_COUNT) +
      HOST_LINK_OFFSET +
      position * NEXT_NETWORK_OFFSET;
    const broadcast = formatIpAddress(readSubnetRange(network.subnet)?.last ?? 0);
    const prefix = String(prefixLengthOf(network.subnet));
    cables.push({
      index: position + 2,
      name,
      fullName: `${name}@if${String(hostEnd)}`,
      description: `<BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue${state} `,
      hardwareLine: `    link/ether ${macAddressOf(container, network.id)} brd ff:ff:ff:ff:ff:ff`,
      address: {
        text: `${ipAddress}/${prefix} brd ${broadcast} scope global ${name}`,
        broadcast,
        subnet: network.subnet,
        ip: ipAddress,
      },
      gateway: network.isInternal ? null : network.gateway,
    });
  }
  return cables;
}

function linkLines(link: Link, request: Exclude<Request, { kind: 'route' }>): string[] {
  const { address } = link;
  if (request.isShort) {
    return address === null
      ? []
      : [`${String(link.index)}: ${link.name}    inet ${address.text}\\       ${LIFETIME}`];
  }
  const lines = [`${String(link.index)}: ${link.fullName}: ${link.description}`];
  if (!request.isIpv4Only) {
    lines.push(link.hardwareLine);
  }
  if (request.kind === 'address' && address !== null) {
    lines.push(`    inet ${address.text}`, `       ${LIFETIME}`);
  }
  return lines;
}

/** Everything outside the container's networks goes to the gateway of the first one. */
function routeLines(links: readonly Link[]): string[] {
  const way = links.find((link) => link.gateway !== null);
  const lines = way === undefined ? [] : [`default via ${way.gateway ?? ''} dev ${way.name} `];
  for (const { address, name } of links) {
    if (address !== null && address.subnet !== null) {
      lines.push(`${address.subnet} dev ${name} scope link  src ${address.ip} `);
    }
  }
  return lines;
}

/** The usage text goes to stderr, with the version of the image's BusyBox. */
function planUsage(typed: string, exitCode: number, context: ProgramContext): ProgramPlan {
  const build = busyBoxBuildOf(context.container);
  if (build === null || build.versionLine === null) {
    return { kind: 'unsupported', what: `${typed} inside this container` };
  }
  const netns = build.isPlainBusyBox ? '[netns PID] [type TYPE ARGS]' : '[netns PID]';
  const output = new ShellOutput();
  const text = `${build.versionLine}

Usage: ip [OPTIONS] address|route|link|tunnel|neigh|rule [ARGS]

OPTIONS := -f[amily] inet|inet6|link | -o[neline]

ip addr add|del IFADDR dev IFACE | show|flush [dev IFACE] [to PREFIX]
ip route list|flush|add|del|change|append|replace|test ROUTE
ip link set IFACE [up|down] [arp on|off] [multicast on|off]
	[promisc on|off] [mtu NUM] [name NAME] [qlen NUM] [address MAC]
	[master IFACE | nomaster] ${netns}
ip tunnel add|change|del|show [NAME]
	[mode ipip|gre|sit] [remote ADDR] [local ADDR] [ttl TTL]
ip neigh show|flush [to PREFIX] [dev DEV] [nud STATE]
ip rule [list] | add|del SELECTOR ACTION`;
  text.split('\n').forEach((line) => {
    output.error(line);
  });
  return ran(context, output, exitCode);
}

function asText(lines: readonly string[]): string {
  return lines.map((line) => `${line}\n`).join('');
}

function ran(context: ProgramContext, output: ShellOutput, exitCode: number): ProgramPlan {
  const plan = planShellResult(context.machine, {
    output,
    exitCode,
    title: "Read the container's network",
    narration:
      'The container has its own network links and addresses, apart from those of the computer.',
  });
  return { kind: 'ran', plan, runsForMs: 0 };
}
