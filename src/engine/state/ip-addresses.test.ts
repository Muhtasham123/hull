import { createTestContainer, createTestImage, machineWith } from '../testing/machine-with';
import {
  findFreeIpAddress,
  formatIpAddress,
  isAddressInSubnet,
  listAddressesOnNetwork,
  parseIpAddress,
} from './ip-addresses';

function findBridge(machine: ReturnType<typeof machineWith>) {
  const bridge = Object.values(machine.networks).find((network) => network.name === 'bridge');
  if (bridge === undefined) {
    throw new Error('A fresh machine always has a bridge network.');
  }
  return bridge;
}

describe('IP addresses', () => {
  it('reads and writes IPv4 addresses', () => {
    expect(parseIpAddress('172.17.0.2')).toBe(2886795266);
    expect(formatIpAddress(2886795266)).toBe('172.17.0.2');
  });

  it('refuses text that is not an IPv4 address', () => {
    expect(parseIpAddress('172.17.0')).toBeNull();
    expect(parseIpAddress('172.17.0.256')).toBeNull();
    expect(parseIpAddress('a.b.c.d')).toBeNull();
  });

  it('knows whether an address is inside a subnet', () => {
    expect(isAddressInSubnet('172.17.0.2', '172.17.0.0/16')).toBe(true);
    expect(isAddressInSubnet('172.18.0.2', '172.17.0.0/16')).toBe(false);
    expect(isAddressInSubnet('172.17.0.2', 'nonsense')).toBe(false);
    expect(isAddressInSubnet('172.17.0.2', '172.17.0.0/40')).toBe(false);
  });

  it('starts at .2 because .1 is the gateway', () => {
    const machine = machineWith({});

    expect(findFreeIpAddress(machine, findBridge(machine))).toBe('172.17.0.2');
  });

  it('skips addresses that containers already use', () => {
    const image = createTestImage();
    const empty = machineWith({ images: [image] });
    const bridge = findBridge(empty);
    const container = createTestContainer(image, {
      endpoints: [{ networkId: bridge.id, ipAddress: '172.17.0.2', aliases: [] }],
    });
    const machine = machineWith({ images: [image], containers: [container] });

    expect(listAddressesOnNetwork(machine, bridge.id)).toEqual(['172.17.0.2']);
    expect(findFreeIpAddress(machine, bridge)).toBe('172.17.0.3');
  });

  it('gives no address on a network without a subnet', () => {
    const machine = machineWith({});
    const host = Object.values(machine.networks).find((network) => network.name === 'host');

    expect(host && findFreeIpAddress(machine, host)).toBeNull();
  });
});
