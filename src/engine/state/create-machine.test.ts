import { findRecordedBlock } from '../../../tests/real-output';
import { assertMachineIsValid } from '../testing/assert-machine-is-valid';
import { TEST_NOW_MS } from '../testing/machine-with';
import { createMachine } from './create-machine';
import { HOST_ENVIRONMENT } from './host-environment';

describe('createMachine', () => {
  it('has the three built-in networks and nothing else', () => {
    const machine = createMachine('seed', TEST_NOW_MS);
    const networks = Object.values(machine.networks);

    expect(networks.map((network) => network.name)).toEqual(['bridge', 'host', 'none']);
    expect(networks.map((network) => network.driver)).toEqual(['bridge', 'host', 'null']);
    expect(machine.images).toEqual({});
    expect(machine.containers).toEqual({});
    expect(machine.volumes).toEqual({});
  });

  it('gives only the bridge network a subnet', () => {
    const networks = Object.values(createMachine('seed', TEST_NOW_MS).networks);

    expect(networks.map((network) => network.subnet)).toEqual(['172.17.0.0/16', null, null]);
  });

  it('opens the host shell of the student in their home folder', () => {
    const machine = createMachine('seed', TEST_NOW_MS);

    expect(machine.sessions).toEqual([
      {
        kind: 'host',
        user: 'student',
        hostname: 'hull',
        currentDirectory: '/home/student',
        env: HOST_ENVIRONMENT,
        shellVariables: {},
        lastExitCode: 0,
      },
    ]);
    expect(machine.hostFiles['/home/student']?.kind).toBe('directory');
  });

  it('makes the home folder that useradd made in the recording', () => {
    // docker run --rm ubuntu:24.04 sh -c 'useradd -m -s /bin/bash student && ls -la ...'
    const block = findRecordedBlock(
      '05-shells.md',
      "docker run --rm ubuntu:24.04 sh -c 'useradd -m -s /bin/bash student && ls -la --time-style=+%s /home/student'",
    );
    const machine = createMachine('seed', TEST_NOW_MS);
    for (const line of block.lines.filter((text) => text.startsWith('-'))) {
      const [mode, , owner, group, size, seconds, name] = line.split(/ +/);
      expect(machine.hostFiles[`/home/student/${name ?? ''}`]).toMatchObject({
        kind: 'file',
        mode,
        owner,
        group,
        sizeBytes: Number(size),
        modifiedAtMs: Number(seconds) * 1000,
      });
    }
    expect(machine.hostFiles['/home/student']).toMatchObject({ mode: 'drwxr-x---' });
  });

  it('gives network IDs that depend on the seed only', () => {
    const first = Object.keys(createMachine('seed', TEST_NOW_MS).networks);
    const later = Object.keys(createMachine('seed', TEST_NOW_MS + 5000).networks);
    const otherSeed = Object.keys(createMachine('other', TEST_NOW_MS).networks);

    expect(later).toEqual(first);
    expect(otherSeed).not.toEqual(first);
  });

  it('obeys every machine rule', () => {
    expect(() => {
      assertMachineIsValid(createMachine('seed', TEST_NOW_MS));
    }).not.toThrow();
  });
});
