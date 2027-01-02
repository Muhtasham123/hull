// @vitest-environment node
import type { Machine, MachineEvent } from '@/engine';
import { findContainer } from '../testing/make-machines';
import { machineAfter, TEST_NOW_MS } from '../testing/play-lines';
import { cuesForEvent } from './cues-for-event';

const machine: Machine = machineAfter('docker run -d --name web -p 8080:80 nginx');
const container = findContainer(machine, 'web');
const [image] = Object.values(machine.images);
const [endpoint] = container.endpoints;
if (image === undefined || endpoint === undefined) {
  throw new Error('The test machine is not complete.');
}
const containerId = container.id;
const [network] = Object.values(machine.networks);
const box = `container:${containerId}`;
const picture = `image:${image.id}`;
const host = 'docker.io';
const digest = 'sha256:abc';
const plug = `plug:${containerId}:${endpoint.networkId}`;
const inside = `inside-port:${containerId}:80`;
const door = `door:${containerId}:0.0.0.0:8080/tcp`;
const doorLine = `door-line:${containerId}:0.0.0.0:8080/tcp`;
const rail = `network:${endpoint.networkId}`;

/** Each event with its motions in short: the kind, the object, and what else matters. */
const TABLE: [MachineEvent, string[]][] = [
  [
    { type: 'container.start-failed', containerId, exitCode: 127, error: 'no such program' },
    [`highlight ${box} error`],
  ],
  [
    { type: 'trace.api-request', method: 'POST', path: '/containers/create' },
    ['travel request client > daemon "POST /containers/create"'],
  ],
  [
    { type: 'trace.registry-request', host, purpose: 'manifest' },
    ['travel request daemon > registry:docker.io "manifest"'],
  ],
  [
    { type: 'trace.layer-download', host, digest, sizeBytes: 1 },
    ['travel layer registry:docker.io > layer:sha256:abc', 'fill layer:sha256:abc'],
  ],
  [{ type: 'trace.layer-extract', digest }, ['highlight layer:sha256:abc accent']],
  [
    { type: 'trace.layer-upload', host, digest, alreadyExists: false },
    ['travel layer layer:sha256:abc > registry:docker.io'],
  ],
  [
    { type: 'trace.layer-upload', host, digest, alreadyExists: true },
    ['highlight registry:docker.io accent'],
  ],
  [
    { type: 'trace.build-context-sent', fileCount: 3, sizeBytes: 2048 },
    ['travel file client > daemon "2.05kB"'],
  ],
  [
    {
      type: 'trace.build-step',
      instruction: 'RUN x',
      line: 2,
      layerDigest: digest,
      sizeBytes: 5,
      isCached: true,
    },
    ['highlight instruction:2 success', 'highlight layer:sha256:abc success'],
  ],
  [
    {
      type: 'trace.build-step',
      instruction: 'RUN x',
      line: 2,
      layerDigest: digest,
      sizeBytes: 5,
      isCached: false,
    },
    ['highlight instruction:2 accent', 'fill layer:sha256:abc'],
  ],
  [
    {
      type: 'trace.build-step',
      instruction: 'RUN y',
      line: 3,
      layerDigest: null,
      sizeBytes: 0,
      isCached: false,
    },
    ['highlight instruction:3 accent'],
  ],
  [{ type: 'trace.build-failed', line: 3 }, ['highlight instruction:3 error']],
  [{ type: 'trace.build-failed', line: null }, []],
  [{ type: 'trace.build-planned', stages: [] }, []],
  [{ type: 'trace.editor-opened', path: '/home/student/a' }, []],
  [
    { type: 'trace.namespaces-created', containerId, namespaces: ['pid'] },
    [`highlight ${box} accent`],
  ],
  [{ type: 'trace.cgroup-created', containerId }, []],
  [
    { type: 'trace.filesystem-mounted', containerId, layerCount: 7 },
    [`highlight ${picture} accent`, `highlight ${box} accent`],
  ],
  [
    { type: 'trace.process-signal', containerId, signal: 'SIGTERM' },
    [`travel signal daemon > ${box} "SIGTERM"`],
  ],
  [
    { type: 'trace.port-conflict', hostPort: 8080, holderContainerId: containerId },
    [`highlight ${box} error`, `highlight ${door} error`],
  ],
  [
    { type: 'trace.dns-lookup', containerId, name: 'db', answer: '172.18.0.2' },
    [`travel request ${box} > ${rail} "db"`, `travel request ${rail} > ${box} "172.18.0.2"`],
  ],
  [
    { type: 'trace.dns-lookup', containerId, name: 'db', answer: null },
    [`travel request ${box} > ${rail} "db"`, `travel request ${rail} > ${box} "no such name"`],
  ],
  [
    {
      type: 'trace.packet',
      from: { kind: 'host' },
      to: { kind: 'container', containerId },
      label: 'GET /',
      isDelivered: true,
      throughPort: null,
    },
    [`travel packet client > ${box} "GET /"`],
  ],
  [
    {
      type: 'trace.packet',
      from: { kind: 'container', containerId },
      to: { kind: 'host' },
      label: '200 OK',
      isDelivered: true,
      throughPort: 8080,
    },
    [`travel packet ${box} > client through ${door} and ${inside} "200 OK"`],
  ],
  [
    {
      type: 'trace.packet',
      from: { kind: 'host' },
      to: { kind: 'host' },
      label: 'port 8081',
      isDelivered: false,
      throughPort: null,
    },
    ['travel packet client > client "port 8081" lost'],
  ],
  [
    {
      type: 'trace.packet',
      from: { kind: 'container', containerId },
      to: { kind: 'internet' },
      label: 'GET /',
      isDelivered: false,
      throughPort: null,
    },
    [`travel packet ${box} > internet "GET /" lost`],
  ],
  [{ type: 'image.added', image }, [`appear ${picture}`]],
  [{ type: 'image.removed', imageId: image.id }, [`disappear ${picture}`]],
  [{ type: 'image.tagged', imageId: image.id, tag: 'a:b' }, [`highlight ${picture} accent`]],
  [{ type: 'image.untagged', imageId: image.id, tag: 'a:b' }, [`highlight ${picture} accent`]],
  [{ type: 'container.created', container }, [`appear ${box}`]],
  [
    {
      type: 'container.created',
      container: { ...container, limits: { ...container.limits, memoryBytes: 64 * 1024 * 1024 } },
    },
    [`appear ${box}`, `appear memory:${containerId}`],
  ],
  [
    { type: 'container.memory-exhausted', containerId },
    [`fill memory:${containerId}`, `highlight memory:${containerId} error`],
  ],
  [{ type: 'container.removed', containerId }, [`disappear ${box}`]],
  [{ type: 'container.renamed', containerId, name: 'x' }, [`highlight ${box} accent`]],
  [
    {
      type: 'container.started',
      containerId,
      atMs: TEST_NOW_MS,
      plannedExit: null,
      startedBy: 'student',
    },
    [
      `change-status ${box}`,
      `appear port:${containerId}`,
      ...[inside, door, doorLine].map((id) => `appear ${id}`),
      ...[1, 20, 21, 22, 23].map((pid) => `appear process:${containerId}:${String(pid)}`),
    ],
  ],
  [{ type: 'container.paused', containerId }, [`change-status ${box}`]],
  [{ type: 'container.unpaused', containerId }, [`change-status ${box}`]],
  [
    { type: 'container.exited', containerId, atMs: TEST_NOW_MS, exitCode: 0 },
    [
      ...[inside, door, doorLine].map((id) => `disappear ${id}`),
      `disappear process:${containerId}:1`,
      `change-status ${box}`,
    ],
  ],
  [
    { type: 'container.exited', containerId, atMs: TEST_NOW_MS, exitCode: 137 },
    [
      ...[inside, door, doorLine].map((id) => `disappear ${id}`),
      `disappear process:${containerId}:1`,
      `change-status ${box}`,
      `highlight ${box} error`,
    ],
  ],
  [{ type: 'container.health-changed', containerId, health: 'healthy' }, [`change-status ${box}`]],
  [{ type: 'container.logged', containerId, lines: [] }, []],
  [{ type: 'network.connected', containerId, endpoint }, [`appear ${plug}`]],
  [
    { type: 'network.disconnected', containerId, networkId: endpoint.networkId },
    [`disappear ${plug}`],
  ],
  [
    { type: 'volume.created', volume: { name: 'data', createdAtMs: 0, files: {}, labels: {} } },
    ['appear volume:data'],
  ],
  [{ type: 'volume.removed', volumeName: 'data' }, ['disappear volume:data']],
  [{ type: 'network.removed', networkId: 'n1' }, ['disappear network:n1']],
  [{ type: 'registry.logged-in', host }, ['highlight registry:docker.io accent']],
  [{ type: 'registry.logged-out', host }, ['highlight registry:docker.io accent']],
  [
    {
      type: 'container.health-checked',
      containerId: 'c1',
      probe: null,
      failingStreak: 0,
      nextAtMs: null,
    },
    [],
  ],
  [{ type: 'build-cache.removed', keys: ['k1'] }, []],
  [{ type: 'session.closed' }, []],
  [{ type: 'host.file-deleted', path: '/a' }, []],
  [{ type: 'container.file-deleted', containerId, path: '/a' }, []],
];

function describeCue(cue: ReturnType<typeof cuesForEvent>[number]): string {
  if (cue.kind === 'travel') {
    const label = cue.label === null ? '' : ` "${cue.label}"`;
    const end = cue.arrives ? '' : ' lost';
    const way =
      cue.throughNodeIds === undefined ? '' : ` through ${cue.throughNodeIds.join(' and ')}`;
    return `travel ${cue.payload} ${cue.fromNodeId} > ${cue.toNodeId}${way}${label}${end}`;
  }
  return `${cue.kind} ${cue.nodeId}${cue.kind === 'highlight' ? ` ${cue.tone}` : ''}`;
}

describe('cuesForEvent', () => {
  it.each(TABLE.map(([event, cues]) => ({ type: event.type, event, cues })))(
    '$type gives $cues',
    ({ event, cues }) => {
      expect(cuesForEvent(event, machine).map(describeCue)).toEqual(cues);
    },
  );

  it('draws a new network', () => {
    if (network === undefined) {
      throw new Error('There is no network.');
    }
    const cues = cuesForEvent({ type: 'network.created', network }, machine);
    expect(cues).toEqual([{ kind: 'appear', nodeId: `network:${network.id}` }]);
  });

  it('outlines a container when its shell opens, and nothing for a shell of the host', () => {
    const inside = machineAfter('docker run -it --name box alpine sh');
    const [hostSession, containerSession] = inside.sessions;
    if (containerSession === undefined) {
      throw new Error('No shell is open.');
    }

    expect(cuesForEvent({ type: 'session.opened', session: containerSession }, inside)).toEqual([
      {
        kind: 'highlight',
        nodeId: `container:${findContainer(inside, 'box').id}`,
        tone: 'accent',
      },
    ]);
    const opened = { ...containerSession, isMainProcess: false, pid: 7 };
    expect(cuesForEvent({ type: 'session.opened', session: opened }, inside)).toContainEqual({
      kind: 'appear',
      nodeId: `process:${findContainer(inside, 'box').id}:7`,
    });
    expect(cuesForEvent({ type: 'session.opened', session: hostSession }, inside)).toEqual([]);
  });

  it('shortens an ID in the path of a request', () => {
    const [cue] = cuesForEvent(
      {
        type: 'trace.api-request',
        method: 'POST',
        path: `/containers/${'ab12'.repeat(16)}/stop?t=10`,
      },
      machine,
    );
    expect(cue).toMatchObject({ label: 'POST /containers/ab12…/stop' });
  });
});
