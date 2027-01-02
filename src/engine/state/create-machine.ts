import { createId } from '../format/id';
import type { Machine, Network } from '../types/machine';
import { HOST_ENVIRONMENT } from './host-environment';
import { createStudentHome } from './student-home';

/** Creates a computer with Docker freshly installed and nothing pulled yet. */
export function createMachine(seed: string, nowMs: number): Machine {
  const builtInNetworks = [
    createBuiltInNetwork(seed, 'bridge', 'bridge', nowMs),
    createBuiltInNetwork(seed, 'host', 'host', nowMs),
    createBuiltInNetwork(seed, 'none', 'null', nowMs),
  ];

  return {
    seed,
    eventCount: 0,
    images: {},
    containers: {},
    networks: Object.fromEntries(builtInNetworks.map((network) => [network.id, network])),
    volumes: {},
    detachedImages: {},
    buildCache: {},
    registries: {
      'docker.io': {
        host: 'docker.io',
        requiresLogin: false,
        isLoggedIn: false,
        repositories: {},
      },
    },
    hostFiles: createStudentHome(nowMs),
    sessions: [
      {
        kind: 'host',
        user: 'student',
        hostname: 'hull',
        currentDirectory: '/home/student',
        env: { ...HOST_ENVIRONMENT },
        shellVariables: {},
        lastExitCode: 0,
      },
    ],
  };
}

function createBuiltInNetwork(
  seed: string,
  name: string,
  driver: Network['driver'],
  nowMs: number,
): Network {
  const hasSubnet = driver === 'bridge';
  return {
    id: createId(seed, 0, `network:${name}`),
    name,
    driver,
    subnet: hasSubnet ? '172.17.0.0/16' : null,
    gateway: hasSubnet ? '172.17.0.1' : null,
    isInternal: false,
    createdAtMs: nowMs,
    labels: {},
  };
}
