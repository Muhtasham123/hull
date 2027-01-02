import { findImageOf } from '../state/selectors';
import { isAddressInSubnet } from '../state/ip-addresses';
import type { Container, Machine } from '../types/machine';

const BUILT_IN_NETWORK_NAMES = ['bridge', 'host', 'none'];
const PORT_HOLDING_STATUSES: readonly Container['status'][] = ['running', 'paused', 'restarting'];

/**
 * Throws an Error naming the first broken rule from 08-simulator-spec.md, section 1.
 * Tests call it after every step, because the student may stop playback at any step.
 */
export function assertMachineIsValid(machine: Machine): void {
  const problems = [
    ...findMissingImages(machine),
    ...findWrongDetachedImages(machine),
    ...findDuplicateNames(machine),
    ...findPortClashes(machine),
    ...findAddressProblems(machine),
    ...findMissingBuiltInNetworks(machine),
    ...findTimeProblems(machine),
    ...findSharedTags(machine),
    ...findMissingVolumes(machine),
    ...findSessionProblems(machine),
  ];
  if (problems.length > 0) {
    throw new Error(`The machine broke its rules:\n- ${problems.join('\n- ')}`);
  }
}

/** An image that was removed while in use stays only for its containers, without a name. */
function findWrongDetachedImages(machine: Machine): string[] {
  const usedIds = new Set(Object.values(machine.containers).map(({ imageId }) => imageId));
  return Object.values(machine.detachedImages)
    .filter(
      ({ id, tags }) => tags.length > 0 || !usedIds.has(id) || machine.images[id] !== undefined,
    )
    .map(({ id }) => `the removed image ${id} is kept for no reason`);
}

function findMissingImages(machine: Machine): string[] {
  return Object.values(machine.containers)
    .filter((container) => findImageOf(machine, container) === undefined)
    .map((container) => `container ${container.name} uses a missing image ${container.imageId}`);
}

function findDuplicateNames(machine: Machine): string[] {
  const problems: string[] = [];
  const containerNames = Object.values(machine.containers).map((container) => container.name);
  const networkNames = Object.values(machine.networks).map((network) => network.name);
  problems.push(
    ...listRepeats(containerNames).map((name) => `container name ${name} is used twice`),
  );
  problems.push(...listRepeats(networkNames).map((name) => `network name ${name} is used twice`));
  for (const [key, volume] of Object.entries(machine.volumes)) {
    if (key !== volume.name) {
      problems.push(`volume ${volume.name} is stored under the key ${key}`);
    }
  }
  return problems;
}

function findPortClashes(machine: Machine): string[] {
  const holders = Object.values(machine.containers).filter((container) =>
    PORT_HOLDING_STATUSES.includes(container.status),
  );
  const bindings = holders.flatMap((container) =>
    container.ports.map((port) => `${port.hostIp}:${String(port.hostPort)}/${port.protocol}`),
  );
  return listRepeats(bindings).map((binding) => `host port ${binding} is published twice`);
}

function findAddressProblems(machine: Machine): string[] {
  const problems: string[] = [];
  const seenAddresses = new Set<string>();
  for (const container of Object.values(machine.containers)) {
    for (const endpoint of container.endpoints) {
      const network = machine.networks[endpoint.networkId];
      if (network === undefined) {
        problems.push(`container ${container.name} is on a missing network ${endpoint.networkId}`);
        continue;
      }
      if (endpoint.ipAddress === '') {
        continue;
      }
      const key = `${network.id}/${endpoint.ipAddress}`;
      if (seenAddresses.has(key)) {
        problems.push(`address ${endpoint.ipAddress} is used twice on ${network.name}`);
      }
      seenAddresses.add(key);
      if (network.subnet === null || !isAddressInSubnet(endpoint.ipAddress, network.subnet)) {
        problems.push(`address ${endpoint.ipAddress} is outside the subnet of ${network.name}`);
      }
    }
  }
  return problems;
}

function findMissingBuiltInNetworks(machine: Machine): string[] {
  const names = new Set(Object.values(machine.networks).map((network) => network.name));
  return BUILT_IN_NETWORK_NAMES.filter((name) => !names.has(name)).map(
    (name) => `the built-in network ${name} is missing`,
  );
}

function findTimeProblems(machine: Machine): string[] {
  const problems: string[] = [];
  for (const container of Object.values(machine.containers)) {
    const isRunning = container.status === 'running' || container.status === 'paused';
    if (isRunning && container.startedAtMs === null) {
      problems.push(`running container ${container.name} has no start time`);
    }
    if (container.status !== 'exited') {
      continue;
    }
    if (container.startedAtMs === null || container.finishedAtMs === null) {
      problems.push(`exited container ${container.name} lacks a start or finish time`);
    }
    if (container.exitCode === null) {
      problems.push(`exited container ${container.name} has no exit code`);
    }
  }
  return problems;
}

function findSharedTags(machine: Machine): string[] {
  const tags = Object.values(machine.images).flatMap((image) => image.tags);
  return listRepeats(tags).map((tag) => `tag ${tag} belongs to more than one image`);
}

function findMissingVolumes(machine: Machine): string[] {
  const problems: string[] = [];
  for (const container of Object.values(machine.containers)) {
    for (const mount of container.mounts) {
      if (mount.kind === 'volume' && machine.volumes[mount.volumeName] === undefined) {
        problems.push(`container ${container.name} mounts a missing volume ${mount.volumeName}`);
      }
    }
  }
  return problems;
}

/** Not in the spec's list, but a shell inside a container that is gone would be a bug too. */
function findSessionProblems(machine: Machine): string[] {
  const [hostSession, ...otherSessions] = machine.sessions;
  const problems: string[] = [];
  if (hostSession.kind !== 'host') {
    problems.push('the first session is not the host shell');
  }
  for (const session of otherSessions) {
    if (session.kind !== 'container') {
      problems.push('a host shell is open inside another shell');
      continue;
    }
    const container = machine.containers[session.containerId];
    if (container?.status !== 'running') {
      problems.push(`a shell is open in container ${session.containerId}, which is not running`);
    }
  }
  return problems;
}

function listRepeats(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) {
      repeated.add(value);
    }
    seen.add(value);
  }
  return [...repeated];
}
