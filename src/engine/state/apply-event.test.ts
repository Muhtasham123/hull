import { createTestContainer, createTestImage, machineWith } from '../testing/machine-with';
import type { MachineEvent } from '../types/events';
import type { BuildCacheEntry, FileEntry, Machine } from '../types/machine';
import { applyEvent, applyEvents } from './apply-event';

const FILE: FileEntry = {
  kind: 'file',
  mode: '-rw-r--r--',
  owner: 'root',
  group: 'root',
  content: 'hi\n',
  sizeBytes: 3,
  modifiedAtMs: 0,
};
const image = createTestImage({ tags: ['alpine:latest'] });
const container = createTestContainer(image, { name: 'web' });

function machineWithContainer(): Machine {
  return machineWith({ images: [image], containers: [container] });
}

function readContainer(machine: Machine) {
  const found = machine.containers[container.id];
  if (found === undefined) {
    throw new Error('The test container should exist.');
  }
  return found;
}

describe('applyEvent', () => {
  it('counts every event and leaves the input alone', () => {
    const machine = machineWith({});
    const before = structuredClone(machine);
    const next = applyEvent(machine, { type: 'trace.api-request', method: 'GET', path: '/info' });

    expect(next.eventCount).toBe(machine.eventCount + 1);
    expect(machine).toEqual(before);
  });

  it('applies a list of events in order', () => {
    const next = applyEvents(machineWith({}), [
      { type: 'image.added', image },
      { type: 'image.tagged', imageId: image.id, tag: 'alpine:3' },
    ]);

    expect(next.images[image.id]?.tags).toEqual(['alpine:latest', 'alpine:3']);
  });
});

describe('image events', () => {
  it('moves a tag from the image that had it', () => {
    const other = createTestImage({ id: 'sha256:other', tags: ['app:1'] });
    const machine = machineWith({ images: [image, other] });
    const next = applyEvent(machine, { type: 'image.tagged', imageId: image.id, tag: 'app:1' });

    expect(next.images[other.id]?.tags).toEqual([]);
    expect(next.images[image.id]?.tags).toEqual(['alpine:latest', 'app:1']);
  });

  it('untags and removes images', () => {
    const machine = machineWith({ images: [image] });
    const untagged = applyEvent(machine, {
      type: 'image.untagged',
      imageId: image.id,
      tag: 'alpine:latest',
    });
    const removed = applyEvent(untagged, { type: 'image.removed', imageId: image.id });

    expect(untagged.images[image.id]?.tags).toEqual([]);
    expect(removed.images).toEqual({});
  });

  it('stores and clears the build cache', () => {
    const entry: BuildCacheEntry = {
      key: 'abc',
      id: 'a'.repeat(25),
      kind: 'step',
      description: 'RUN true',
      files: {},
      packages: { hasLists: false, installed: [] },
      sizeBytes: 0,
      isExported: false,
      createdAtMs: 0,
      usageCount: 1,
      layer: {
        digest: 'sha256:abc',
        createdBy: 'RUN true',
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: false,
        createdAtMs: 0,
        comment: 'buildkit.dockerfile.v0',
      },
      lastUsedAtMs: 0,
    };
    const stored = applyEvent(machineWith({}), { type: 'build-cache.stored', entry });
    const cleared = applyEvent(stored, {
      type: 'build-cache.removed',
      keys: Object.keys(stored.buildCache),
    });

    expect(stored.buildCache['abc']).toEqual(entry);
    expect(cleared.buildCache).toEqual({});
  });
});

describe('registry events', () => {
  it('logs in, pushes and logs out', () => {
    const events: MachineEvent[] = [
      { type: 'registry.logged-in', host: 'docker.io' },
      { type: 'registry.image-pushed', host: 'docker.io', repository: 'me/app', tag: 'v1', image },
    ];
    const pushed = applyEvents(machineWith({}), events);
    const loggedOut = applyEvent(pushed, { type: 'registry.logged-out', host: 'docker.io' });

    expect(pushed.registries['docker.io']?.isLoggedIn).toBe(true);
    expect(pushed.registries['docker.io']?.repositories['me/app']?.['v1']).toEqual(image);
    expect(loggedOut.registries['docker.io']?.isLoggedIn).toBe(false);
  });

  it('adds a tag to a repository that already has one', () => {
    const events: MachineEvent[] = [
      { type: 'registry.image-pushed', host: 'docker.io', repository: 'me/app', tag: 'v1', image },
      { type: 'registry.image-pushed', host: 'docker.io', repository: 'me/app', tag: 'v2', image },
    ];
    const machine = applyEvents(machineWith({}), events);

    expect(Object.keys(machine.registries['docker.io']?.repositories['me/app'] ?? {})).toEqual([
      'v1',
      'v2',
    ]);
  });

  it('stops on a registry that does not exist', () => {
    expect(() =>
      applyEvent(machineWith({}), { type: 'registry.logged-in', host: 'nowhere' }),
    ).toThrow('Event refers to a registry that does not exist: nowhere');
  });
});

describe('container events', () => {
  it('starts, pauses, unpauses and exits a container', () => {
    const started = applyEvent(machineWithContainer(), {
      type: 'container.started',
      containerId: container.id,
      atMs: 10,
      plannedExit: { atMs: 50, exitCode: 0 },
      startedBy: 'student',
    });
    const paused = applyEvent(started, { type: 'container.paused', containerId: container.id });
    const unpaused = applyEvent(paused, { type: 'container.unpaused', containerId: container.id });
    const exited = applyEvent(unpaused, {
      type: 'container.exited',
      containerId: container.id,
      atMs: 20,
      exitCode: 137,
    });

    expect(readContainer(started)).toMatchObject({
      status: 'running',
      startedAtMs: 10,
      plannedExit: { atMs: 50, exitCode: 0 },
    });
    expect(readContainer(paused).status).toBe('paused');
    expect(readContainer(unpaused).status).toBe('running');
    expect(readContainer(exited)).toMatchObject({
      status: 'exited',
      exitCode: 137,
      finishedAtMs: 20,
      plannedExit: null,
      health: 'none',
    });
  });

  it('clears the old exit code but keeps the exit time when a container starts again', () => {
    const exited = applyEvents(machineWithContainer(), [
      {
        type: 'container.started',
        containerId: container.id,
        atMs: 10,
        plannedExit: null,
        startedBy: 'student',
      },
      { type: 'container.exited', containerId: container.id, atMs: 20, exitCode: 0 },
      {
        type: 'container.started',
        containerId: container.id,
        atMs: 30,
        plannedExit: null,
        startedBy: 'student',
      },
    ]);

    // docker inspect still shows the last exit in State.FinishedAt; see 10-inspect.md.
    expect(readContainer(exited)).toMatchObject({
      exitCode: null,
      finishedAtMs: 20,
      startedAtMs: 30,
    });
  });

  it('renames, records health, logs and files, then removes a container', () => {
    const machine = applyEvents(machineWithContainer(), [
      { type: 'container.renamed', containerId: container.id, name: 'site' },
      { type: 'container.health-changed', containerId: container.id, health: 'healthy' },
      {
        type: 'container.logged',
        containerId: container.id,
        lines: [{ atMs: 0, stream: 'stdout', text: 'ready' }],
      },
      { type: 'container.file-written', containerId: container.id, path: '/a', entry: FILE },
      { type: 'container.file-written', containerId: container.id, path: '/b', entry: FILE },
      { type: 'container.file-deleted', containerId: container.id, path: '/a' },
    ]);

    expect(readContainer(machine)).toMatchObject({ name: 'site', health: 'healthy' });
    expect(readContainer(machine).logs.map((line) => line.text)).toEqual(['ready']);
    expect(Object.keys(readContainer(machine).writableLayer)).toEqual(['/b']);
    expect(
      applyEvent(machine, { type: 'container.removed', containerId: container.id }).containers,
    ).toEqual({});
  });

  it('stops on a container that does not exist', () => {
    expect(() =>
      applyEvent(machineWith({}), { type: 'container.paused', containerId: 'missing' }),
    ).toThrow('Event refers to a container that does not exist: missing');
  });
});

describe('network events', () => {
  it('creates, connects, disconnects and removes a network', () => {
    const network = {
      id: 'net1',
      name: 'appnet',
      driver: 'bridge' as const,
      subnet: '172.18.0.0/16',
      gateway: '172.18.0.1',
      isInternal: false,
      createdAtMs: 0,
      labels: {},
    };
    const endpoint = { networkId: 'net1', ipAddress: '172.18.0.2', aliases: [] };
    const connected = applyEvents(machineWithContainer(), [
      { type: 'network.created', network },
      { type: 'network.connected', containerId: container.id, endpoint },
    ]);
    const disconnected = applyEvent(connected, {
      type: 'network.disconnected',
      containerId: container.id,
      networkId: 'net1',
    });
    const removed = applyEvent(disconnected, { type: 'network.removed', networkId: 'net1' });

    expect(readContainer(connected).endpoints).toEqual([endpoint]);
    expect(readContainer(disconnected).endpoints).toEqual([]);
    expect(removed.networks['net1']).toBeUndefined();
  });
});

describe('volume events', () => {
  it('creates a volume, writes and deletes files, then removes it', () => {
    const machine = applyEvents(machineWith({}), [
      { type: 'volume.created', volume: { name: 'data', createdAtMs: 0, files: {}, labels: {} } },
      { type: 'volume.file-written', volumeName: 'data', path: '/a', entry: FILE },
      { type: 'volume.file-written', volumeName: 'data', path: '/b', entry: FILE },
      { type: 'volume.file-deleted', volumeName: 'data', path: '/a' },
    ]);

    expect(Object.keys(machine.volumes['data']?.files ?? {})).toEqual(['/b']);
    expect(applyEvent(machine, { type: 'volume.removed', volumeName: 'data' }).volumes).toEqual({});
  });
});

describe('host and session events', () => {
  it('writes and deletes files on the host', () => {
    const written = applyEvent(machineWith({}), {
      type: 'host.file-written',
      path: '/tmp/a',
      entry: FILE,
    });
    const deleted = applyEvent(written, { type: 'host.file-deleted', path: '/tmp/a' });

    expect(written.hostFiles['/tmp/a']).toEqual(FILE);
    expect(deleted.hostFiles['/tmp/a']).toBeUndefined();
  });

  it('opens a shell, changes its folder and closes it', () => {
    const session = {
      kind: 'container' as const,
      containerId: container.id,
      shell: 'sh' as const,
      currentDirectory: '/',
      isMainProcess: false,
      pid: 7,
      command: 'sh',
      openedAtMs: 0,
      lastExitCode: 0,
      user: '',
      env: {},
      shellVariables: {},
      previousDirectory: null,
    };
    const opened = applyEvents(machineWithContainer(), [
      { type: 'session.opened', session },
      { type: 'session.directory-changed', path: '/etc' },
      { type: 'session.exit-code-set', exitCode: 127 },
    ]);
    const closed = applyEvent(opened, { type: 'session.closed' });

    expect(opened.sessions[1]).toEqual({
      ...session,
      currentDirectory: '/etc',
      previousDirectory: '/',
      lastExitCode: 127,
    });
    expect(opened.sessions[0].currentDirectory).toBe('/home/student');
    expect(closed.sessions).toHaveLength(1);
  });

  it('keeps variables of the host shell apart from exported ones', () => {
    const machine = applyEvents(machineWithContainer(), [
      { type: 'session.shell-variable-set', name: 'NAME', value: 'web' },
      { type: 'session.variable-set', name: 'COLOR', value: 'red' },
    ]);

    expect(machine.sessions[0].shellVariables).toEqual({ NAME: 'web' });
    expect(machine.sessions[0].env['COLOR']).toBe('red');
    expect(machine.sessions[0].env['NAME']).toBeUndefined();
  });

  it('changes the folder of the host shell when it is the only one', () => {
    const machine = applyEvent(machineWith({}), {
      type: 'session.directory-changed',
      path: '/tmp',
    });

    expect(machine.sessions[0].currentDirectory).toBe('/tmp');
  });

  it('sets a variable in the host shell', () => {
    const machine = applyEvent(machineWith({}), {
      type: 'session.variable-set',
      name: 'NAME',
      value: 'web',
    });

    expect(machine.sessions[0].env['NAME']).toBe('web');
  });

  it('refuses to close the host shell', () => {
    expect(() => applyEvent(machineWith({}), { type: 'session.closed' })).toThrow(
      'The host shell cannot be closed.',
    );
  });
});

describe('trace events', () => {
  it('change nothing but the event count', () => {
    const machine = machineWith({});
    const traces: MachineEvent[] = [
      { type: 'trace.registry-request', host: 'docker.io', purpose: 'manifest' },
      { type: 'trace.layer-download', host: 'docker.io', digest: 'sha256:a', sizeBytes: 1 },
      { type: 'trace.layer-extract', digest: 'sha256:a' },
      { type: 'trace.layer-upload', host: 'docker.io', digest: 'sha256:a', alreadyExists: false },
      { type: 'trace.build-context-sent', fileCount: 1, sizeBytes: 1 },
      {
        type: 'trace.build-step',
        instruction: 'RUN true',
        line: 2,
        layerDigest: null,
        sizeBytes: 0,
        isCached: false,
      },
      { type: 'trace.build-planned', stages: [] },
      { type: 'trace.build-failed', line: 2 },
      { type: 'trace.editor-opened', path: '/home/student/notes.txt' },
      { type: 'trace.namespaces-created', containerId: 'a', namespaces: ['pid'] },
      { type: 'trace.cgroup-created', containerId: 'a' },
      { type: 'trace.filesystem-mounted', containerId: 'a', layerCount: 1 },
      { type: 'trace.process-signal', containerId: 'a', signal: 'SIGTERM' },
      { type: 'trace.port-conflict', hostPort: 8080, holderContainerId: 'a' },
      { type: 'trace.dns-lookup', containerId: 'a', name: 'cache', answer: null },
      {
        type: 'trace.packet',
        from: { kind: 'host' },
        to: { kind: 'internet' },
        label: 'GET',
        isDelivered: true,
        throughPort: null,
      },
    ];
    const next = applyEvents(machine, traces);

    expect({ ...next, eventCount: machine.eventCount }).toEqual(machine);
    expect(next.eventCount).toBe(machine.eventCount + traces.length);
  });
});
