import { createId } from '../format/id';
import type { Container, Machine } from '../types/machine';

/*
 * How a program in a container finds another container, as section 7 of
 * docs/08-simulator-spec.md says: Docker's DNS answers names only on networks the two
 * containers share, and never on the default bridge network. The simulated host has no
 * IPv6, so localhost is 127.0.0.1.
 */

export type Peer =
  /** Who answers, at which address, and the address the asking container comes from. */
  | { kind: 'found'; container: Container; address: string; clientAddress: string }
  /** Docker's DNS has no such name for this container: "bad address". */
  | { kind: 'unknown' }
  /** Somewhere the simulator does not reach, such as the internet. */
  | { kind: 'unsupported'; what: string };

const LOOPBACK = '127.0.0.1';
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;
/** The short ID Docker's DNS also answers to, as DNSNames in "docker inspect" shows. */
const SHORT_ID_LENGTH = 12;

export function findPeer(machine: Machine, from: Container, host: string): Peer {
  if (host === 'localhost' || host === LOOPBACK) {
    return { kind: 'found', container: from, address: LOOPBACK, clientAddress: LOOPBACK };
  }
  if (IPV4.test(host)) {
    return findByAddress(machine, from, host);
  }
  if (host.includes('.') || host.includes(':')) {
    return { kind: 'unsupported', what: `a connection to ${host}, outside the computer` };
  }
  return findByName(machine, from, host);
}

/** The answer of Docker's DNS, for "trace.dns-lookup": null when it has none. */
export function lookUpName(machine: Machine, from: Container, name: string): string | null {
  const peer = findByName(machine, from, name);
  return peer.kind === 'found' ? peer.address : null;
}

function findByName(machine: Machine, from: Container, name: string): Peer {
  for (const own of from.endpoints) {
    const network = machine.networks[own.networkId];
    if (network === undefined || network.name === 'bridge') {
      continue;
    }
    for (const container of Object.values(machine.containers)) {
      const endpoint = container.endpoints.find((each) => each.networkId === own.networkId);
      if (endpoint === undefined || !answersTo(container, endpoint.aliases, name)) {
        continue;
      }
      return {
        kind: 'found',
        container,
        address: endpoint.ipAddress,
        clientAddress: own.ipAddress,
      };
    }
  }
  return { kind: 'unknown' };
}

function answersTo(container: Container, aliases: readonly string[], name: string): boolean {
  return (
    container.status === 'running' &&
    (container.name === name ||
      aliases.includes(name) ||
      container.id.slice(0, SHORT_ID_LENGTH) === name)
  );
}

function findByAddress(machine: Machine, from: Container, address: string): Peer {
  for (const own of from.endpoints) {
    for (const container of Object.values(machine.containers)) {
      const endpoint = container.endpoints.find(
        (each) => each.networkId === own.networkId && each.ipAddress === address,
      );
      if (endpoint !== undefined && container.status === 'running') {
        return { kind: 'found', container, address, clientAddress: own.ipAddress };
      }
    }
  }
  return { kind: 'unsupported', what: `a connection to ${address}, which no shared network has` };
}

const MAC_BYTES = 6;
const HEX = 16;
const HEX_PER_BYTE = 2;
/** Docker's own MAC addresses are "locally administered": that bit is set, the lowest clear. */
const LOCAL_MAC_MASK = 0xfc;
const LOCAL_MAC_BITS = 0x02;

/** The MAC address of the container's end of a network, new on every start. */
export function macAddressOf(container: Container, networkId: string): string {
  const hex = createId(container.id, container.startedAtMs ?? 0, `mac:${networkId}`);
  const bytes: number[] = [];
  for (let index = 0; index < MAC_BYTES; index += 1) {
    bytes.push(Number.parseInt(hex.slice(index * HEX_PER_BYTE, (index + 1) * HEX_PER_BYTE), HEX));
  }
  bytes[0] = ((bytes[0] ?? 0) & LOCAL_MAC_MASK) | LOCAL_MAC_BITS;
  return bytes.map((byte) => byte.toString(HEX).padStart(HEX_PER_BYTE, '0')).join(':');
}

/** "172.17.0.0/16" gives 16. */
export function prefixLengthOf(subnet: string | null): number {
  return Number(subnet?.split('/')[1] ?? 0);
}
