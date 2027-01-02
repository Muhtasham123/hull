import { createId } from '../format/id';
import { applyEvents } from '../state/apply-event';
import { createMachine } from '../state/create-machine';
import type { MachineEvent } from '../types/events';
import type { Container, Image, Machine } from '../types/machine';

/** The fixed time every engine test uses: 1 January 2027, midnight UTC. */
export const TEST_NOW_MS = Date.UTC(2027, 0, 1);
export const TEST_SEED = 'test';

export interface MachineContents {
  images?: Image[];
  containers?: Container[];
  seed?: string;
  nowMs?: number;
}

/**
 * A fresh machine that already holds the given images and containers.
 * They are added through events, so the result is exactly what the reducer would build.
 */
export function machineWith(contents: MachineContents): Machine {
  const machine = createMachine(contents.seed ?? TEST_SEED, contents.nowMs ?? TEST_NOW_MS);
  const events: MachineEvent[] = [];
  for (const image of contents.images ?? []) {
    events.push({ type: 'image.added', image });
  }
  for (const container of contents.containers ?? []) {
    events.push({ type: 'container.created', container });
  }
  return applyEvents(machine, events);
}

/** A small image with sensible defaults, for tests that do not care about real values. */
export function createTestImage(overrides: Partial<Image> = {}): Image {
  return {
    id: `sha256:${createId(TEST_SEED, 0, `image:${overrides.tags?.[0] ?? 'test'}`)}`,
    tags: ['test:latest'],
    layers: [],
    contentSizeBytes: 1000,
    diskUsageBytes: 4000,
    createdAtMs: TEST_NOW_MS,
    config: {
      env: {},
      entrypoint: [],
      cmd: ['sh'],
      workingDir: '/',
      user: '',
      exposedPorts: [],
      volumePaths: [],
      labels: {},
      healthcheck: null,
    },
    behaviourId: 'interactive-shell',
    reusedLayerDigests: [],
    built: null,
    ...overrides,
  };
}

/** A created container of the given image, with sensible defaults. */
export function createTestContainer(image: Image, overrides: Partial<Container> = {}): Container {
  return {
    id: createId(TEST_SEED, 0, `container:${overrides.name ?? 'test'}`),
    name: 'test',
    imageId: image.id,
    imageReference: image.tags[0] ?? image.id,
    command: image.config.cmd,
    entrypoint: image.config.entrypoint,
    hostname: 'testhostname',
    status: 'created',
    health: 'none',
    healthChecks: { failingStreak: 0, log: [], nextAtMs: null },
    healthcheck: image.config.healthcheck,
    exitCode: null,
    startError: '',
    createdAtMs: TEST_NOW_MS,
    startedAtMs: null,
    finishedAtMs: null,
    isOomKilled: false,
    plannedExit: null,
    nextRoundAtMs: null,
    server: null,
    env: {},
    workingDir: '/',
    user: '',
    ports: [],
    mounts: [],
    endpoints: [],
    limits: { memoryBytes: null, memorySwapBytes: null, cpus: null, pids: null },
    restartPolicy: { kind: 'no' },
    restarts: { count: 0, waitMs: 0, nextStartAtMs: null },
    programs: { lastPid: 0, started: [] },
    packages: { hasLists: false, installed: [] },
    built: null,
    isAutoRemoved: false,
    isDetached: true,
    isInteractive: false,
    hasTty: false,
    publishesAllPorts: false,
    labels: {},
    writableLayer: {},
    logs: [],
    ...overrides,
  };
}
