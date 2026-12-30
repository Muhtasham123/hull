import { applyEvents } from '@/engine';
import type { Container, Machine, MachineEvent } from '@/engine';
import { machineAfter, TEST_NOW_MS } from './play-lines';

/** A machine with this many containers of alpine, named "web-1", "web-2" and so on. */
export function machineWithContainers(count: number, makeName = nameOf): Machine {
  const machine = machineAfter('docker run -d --name first -p 8080:80 nginx');
  const [first] = Object.values(machine.containers);
  if (first === undefined) {
    throw new Error('The first container is missing.');
  }
  const events = Array.from({ length: count - 1 }, (_, index) => ({
    type: 'container.created' as const,
    container: copyContainer(first, index + 2, makeName(index + 2)),
  }));
  return applyEvents(machine, events);
}

function nameOf(number: number): string {
  return `web-${String(number)}`;
}

function copyContainer(container: Container, number: number, name: string): Container {
  return {
    ...container,
    id: String(number).padStart(64, '0'),
    name,
    createdAtMs: container.createdAtMs + number,
    ports: container.ports.map((port) => ({ ...port, hostPort: port.hostPort + number })),
    endpoints: container.endpoints.map((endpoint) => ({
      ...endpoint,
      ipAddress: `172.17.0.${String(number + 1)}`,
    })),
  };
}

/** Networks and volumes come with commands of later phases, so events add them here. */
export function addNetwork(machine: Machine, name: string): Machine {
  return applyEvents(machine, [
    {
      type: 'network.created',
      network: {
        id: `network-${name}`,
        name,
        driver: 'bridge',
        subnet: '172.18.0.0/16',
        gateway: '172.18.0.1',
        isInternal: false,
        createdAtMs: TEST_NOW_MS,
        labels: {},
      },
    },
  ]);
}

export function addVolumes(machine: Machine, ...names: string[]): Machine {
  const events: MachineEvent[] = names.map((name, index) => ({
    type: 'volume.created',
    volume: { name, createdAtMs: TEST_NOW_MS + index, files: {}, labels: {} },
  }));
  return applyEvents(machine, events);
}

export function findContainer(machine: Machine, name: string): Container {
  const container = Object.values(machine.containers).find((each) => each.name === name);
  if (container === undefined) {
    throw new Error(`There is no container named ${name}.`);
  }
  return container;
}
