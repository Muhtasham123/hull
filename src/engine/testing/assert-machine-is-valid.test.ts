import { applyEvent } from '../state/apply-event';
import type { Container, Machine } from '../types/machine';
import { assertMachineIsValid } from './assert-machine-is-valid';
import { createTestContainer, createTestImage, machineWith, TEST_NOW_MS } from './machine-with';

const image = createTestImage({ tags: ['alpine:latest'] });

function running(name: string, overrides: Partial<Container> = {}): Container {
  return createTestContainer(image, {
    name,
    status: 'running',
    startedAtMs: TEST_NOW_MS,
    ...overrides,
  });
}

function findBridgeId(machine: Machine): string {
  const bridge = Object.values(machine.networks).find((network) => network.name === 'bridge');
  return bridge?.id ?? '';
}

function expectBroken(machine: Machine, message: string): void {
  expect(() => {
    assertMachineIsValid(machine);
  }).toThrow(message);
}

describe('assertMachineIsValid', () => {
  it('accepts a machine that obeys every rule', () => {
    const machine = machineWith({ images: [image], containers: [running('web')] });

    expect(() => {
      assertMachineIsValid(machine);
    }).not.toThrow();
  });

  it('rule 1: a container needs its image', () => {
    const machine = machineWith({ containers: [running('web')] });

    expectBroken(machine, 'container web uses a missing image');
  });

  it('rule 2: names are unique', () => {
    const first = running('web');
    const second = running('web', { id: 'other' });
    const machine = machineWith({ images: [image], containers: [first, second] });

    expectBroken(machine, 'container name web is used twice');
  });

  it('rule 2: a network name is used once', () => {
    const machine = machineWith({});
    const copy = { ...Object.values(machine.networks)[0], id: 'copy', name: 'bridge' };
    const broken = applyEvent(machine, {
      type: 'network.created',
      network: copy as Machine['networks'][string],
    });

    expectBroken(broken, 'network name bridge is used twice');
  });

  it('rule 2: a volume is stored under its own name', () => {
    const machine = machineWith({});
    machine.volumes['wrong'] = { name: 'data', createdAtMs: 0, files: {}, labels: {} };

    expectBroken(machine, 'volume data is stored under the key wrong');
  });

  it('rule 3: two running containers cannot publish the same host port', () => {
    const port = {
      hostIp: '0.0.0.0',
      hostPort: 8080,
      containerPort: 80,
      protocol: 'tcp' as const,
      binding: null,
    };
    const first = running('web', { ports: [port] });
    const second = running('web2', { id: 'second', ports: [port] });
    const machine = machineWith({ images: [image], containers: [first, second] });

    expectBroken(machine, 'host port 0.0.0.0:8080/tcp is published twice');
  });

  it('rule 3: a created container may name a port that is taken', () => {
    const port = {
      hostIp: '0.0.0.0',
      hostPort: 8080,
      containerPort: 80,
      protocol: 'tcp' as const,
      binding: null,
    };
    const first = running('web', { ports: [port] });
    const second = createTestContainer(image, { id: 'second', name: 'web2', ports: [port] });

    expect(() => {
      assertMachineIsValid(machineWith({ images: [image], containers: [first, second] }));
    }).not.toThrow();
  });

  it('rule 4: an address is used once per network, inside its subnet', () => {
    const empty = machineWith({});
    const bridgeId = findBridgeId(empty);
    const endpoint = { networkId: bridgeId, ipAddress: '172.17.0.2', aliases: [] };
    const first = running('web', { endpoints: [endpoint] });
    const second = running('web2', { id: 'second', endpoints: [endpoint] });
    const outside = running('web3', {
      id: 'third',
      endpoints: [{ networkId: bridgeId, ipAddress: '10.0.0.2', aliases: [] }],
    });
    const machine = machineWith({ images: [image], containers: [first, second, outside] });

    expectBroken(machine, 'address 172.17.0.2 is used twice on bridge');
    expectBroken(machine, 'address 10.0.0.2 is outside the subnet of bridge');
  });

  it('rule 4: an endpoint needs its network', () => {
    const container = running('web', {
      endpoints: [{ networkId: 'missing', ipAddress: '172.17.0.2', aliases: [] }],
    });

    expectBroken(machineWith({ images: [image], containers: [container] }), 'on a missing network');
  });

  it('rule 5: the built-in networks always exist', () => {
    const machine = machineWith({});
    const bridgeId = findBridgeId(machine);

    expectBroken(
      applyEvent(machine, { type: 'network.removed', networkId: bridgeId }),
      'bridge is missing',
    );
  });

  it('rule 6: running and exited containers have the right times', () => {
    const noStart = running('web', { startedAtMs: null });
    const noFinish = createTestContainer(image, {
      id: 'second',
      name: 'old',
      status: 'exited',
      startedAtMs: TEST_NOW_MS,
    });
    const machine = machineWith({ images: [image], containers: [noStart, noFinish] });

    expectBroken(machine, 'running container web has no start time');
    expectBroken(machine, 'exited container old lacks a start or finish time');
    expectBroken(machine, 'exited container old has no exit code');
  });

  it('rule 7: a tag belongs to one image', () => {
    const copy = createTestImage({ id: 'sha256:copy', tags: ['alpine:latest'] });

    expectBroken(
      machineWith({ images: [image, copy] }),
      'tag alpine:latest belongs to more than one image',
    );
  });

  it('rule 8: a mounted volume exists', () => {
    const container = running('web', {
      mounts: [{ kind: 'volume', volumeName: 'data', target: '/data', isReadOnly: false }],
    });

    expectBroken(
      machineWith({ images: [image], containers: [container] }),
      'mounts a missing volume data',
    );
  });

  it('extra rule: a shell is only open in a running container', () => {
    const container = createTestContainer(image, { name: 'web' });
    const machine = applyEvent(machineWith({ images: [image], containers: [container] }), {
      type: 'session.opened',
      session: {
        kind: 'container',
        containerId: container.id,
        shell: 'sh',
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
      },
    });

    expectBroken(machine, 'which is not running');
  });
});
