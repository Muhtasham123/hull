import type { Machine, Network } from '../types/machine';

const BITS_PER_ADDRESS = 32;
const OCTET_COUNT = 4;
const OCTET_MAX = 255;
/** The network address and the gateway are taken, so containers start at .2. */
const FIRST_CONTAINER_HOST_NUMBER = 2;

/** Turns "172.17.0.2" into a number, or returns null when the text is not an IPv4 address. */
export function parseIpAddress(text: string): number | null {
  const parts = text.split('.');
  if (parts.length !== OCTET_COUNT) {
    return null;
  }
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) {
      return null;
    }
    const octet = Number(part);
    if (octet > OCTET_MAX) {
      return null;
    }
    value = value * (OCTET_MAX + 1) + octet;
  }
  return value;
}

export function formatIpAddress(value: number): string {
  const octets: number[] = [];
  let rest = value;
  for (let index = 0; index < OCTET_COUNT; index += 1) {
    octets.unshift(rest % (OCTET_MAX + 1));
    rest = Math.floor(rest / (OCTET_MAX + 1));
  }
  return octets.join('.');
}

/** True when the address lies inside a subnet written as "172.17.0.0/16". */
export function isAddressInSubnet(address: string, subnet: string): boolean {
  const range = readSubnetRange(subnet);
  const value = parseIpAddress(address);
  if (range === null || value === null) {
    return false;
  }
  return value >= range.first && value <= range.last;
}

/**
 * Picks the lowest free address for a new endpoint on a network, as Docker does.
 * Returns null for networks without a subnet, such as host and none.
 */
export function findFreeIpAddress(machine: Machine, network: Network): string | null {
  if (network.subnet === null) {
    return null;
  }
  const range = readSubnetRange(network.subnet);
  if (range === null) {
    throw new Error(`Network ${network.name} has an unreadable subnet: ${network.subnet}`);
  }
  const usedAddresses = new Set(listAddressesOnNetwork(machine, network.id));
  if (network.gateway !== null) {
    usedAddresses.add(network.gateway);
  }
  for (let value = range.first + FIRST_CONTAINER_HOST_NUMBER; value < range.last; value += 1) {
    const candidate = formatIpAddress(value);
    if (!usedAddresses.has(candidate)) {
      return candidate;
    }
  }
  return null;
}

export function listAddressesOnNetwork(machine: Machine, networkId: string): string[] {
  const addresses: string[] = [];
  for (const container of Object.values(machine.containers)) {
    for (const endpoint of container.endpoints) {
      if (endpoint.networkId === networkId && endpoint.ipAddress !== '') {
        addresses.push(endpoint.ipAddress);
      }
    }
  }
  return addresses;
}

/** The first and last address of a subnet written as "172.17.0.0/16", as numbers. */
export function readSubnetRange(subnet: string): { first: number; last: number } | null {
  const [addressText = '', prefixText = ''] = subnet.split('/');
  const base = parseIpAddress(addressText);
  const prefixLength = Number(prefixText);
  if (base === null || !Number.isInteger(prefixLength)) {
    return null;
  }
  if (prefixLength < 0 || prefixLength > BITS_PER_ADDRESS) {
    return null;
  }
  const size = 2 ** (BITS_PER_ADDRESS - prefixLength);
  const first = Math.floor(base / size) * size;
  return { first, last: first + size - 1 };
}
