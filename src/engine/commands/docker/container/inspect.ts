import { findCatalogueImageById } from '../../../catalogue/catalogue';
import {
  GO_NIL_LIST,
  GO_NIL_MAP,
  GO_NIL_POINTER,
  goMap,
  goSet,
  goStruct,
  OMITTED_MAP,
  OMITTED_POINTER,
  OMITTED_TEXT,
} from '../../../format/go-template';
import type { TemplateValue } from '../../../format/go-template';
import { createId, shortenId } from '../../../format/id';
import { mainProcessPid } from '../../../state/process-ids';
import { lookUpContainer } from '../../../state/selectors';
import type { CommandDefinition } from '../../../types/command';
import type {
  Container,
  Machine,
  Network,
  NetworkEndpoint,
  RestartPolicy,
} from '../../../types/machine';
import { FORMAT_OPTION, planInspect } from '../inspect-output';
import type { InspectLookup } from '../inspect-output';

/*
 * "docker container inspect": what Docker knows about a container, as JSON. The keys,
 * their order and how they change with the container's state come from
 * docs/real-output/08-containers.md and 10-inspect.md. Left out, because the simulator
 * does not keep them: HostConfig.ConsoleSize, the size of the student's terminal, and
 * ImageManifestDescriptor, the image's manifest for this platform.
 */

const ZERO_TIME = '0001-01-01T00:00:00Z';
const NANO_CPUS_PER_CPU = 1_000_000_000;
const SHARED_MEMORY_BYTES = 67_108_864;
const MAC_BYTES = 6;
const HEX_PER_BYTE = 2;
const HEX = 16;
/** Docker's own MAC addresses are "locally administered": that bit is set, the lowest clear. */
const LOCAL_MAC_BITS = 0x02;
const LOCAL_MAC_MASK = 0xfc;

const MASKED_PATHS = [
  '/proc/acpi',
  '/proc/asound',
  '/proc/interrupts',
  '/proc/kcore',
  '/proc/keys',
  '/proc/latency_stats',
  '/proc/sched_debug',
  '/proc/scsi',
  '/proc/timer_list',
  '/proc/timer_stats',
  '/sys/devices/virtual/powercap',
  '/sys/firmware',
];
const READONLY_PATHS = ['/proc/bus', '/proc/fs', '/proc/irq', '/proc/sys', '/proc/sysrq-trigger'];

export const containerInspectCommand: CommandDefinition = {
  path: ['docker', 'container', 'inspect'],
  completes: 'containers',
  summary: 'Display detailed information on one or more containers',
  usage: 'docker container inspect [OPTIONS] CONTAINER [CONTAINER...]',
  options: [FORMAT_OPTION],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) =>
    planInspect(parsed, context, (machine, text) =>
      findContainerObject(machine, text, 'container'),
    ),
};

/** "wording" picks the error: plain "docker inspect" only says nothing fits. */
export function findContainerObject(
  machine: Machine,
  text: string,
  wording: 'container' | 'any',
): InspectLookup {
  const found = lookUpContainer(machine, text);
  const apiPath = `/containers/${text}/json`;
  if (found.kind === 'ambiguous') {
    return { kind: 'unsupported', what: `a container ID prefix that fits more than one: ${text}` };
  }
  if (found.kind === 'missing') {
    const message =
      wording === 'any'
        ? `error: no such object: ${text}`
        : `Error response from daemon: No such container: ${text}`;
    return { kind: 'missing', message, apiPath };
  }
  const unsupported = unsupportedPart(found.value, machine);
  if (unsupported !== null) {
    return { kind: 'unsupported', what: `docker inspect of ${unsupported}` };
  }
  return { kind: 'found', data: containerInspectData(found.value, machine), apiPath };
}

/** What this container has that was never recorded in "docker inspect", or null. */
function unsupportedPart(container: Container, machine: Machine): string | null {
  if (container.status === 'restarting' || container.status === 'dead') {
    return `a container that is ${container.status}`;
  }
  if (container.health !== 'none') {
    return 'a container with a health check';
  }
  const image = machine.images[container.imageId];
  if (container.mounts.length > 0 || (image?.config.volumePaths.length ?? 0) > 0) {
    return 'a container with volumes';
  }
  const otherNetwork = container.endpoints.find(
    (endpoint) => machine.networks[endpoint.networkId]?.name !== 'bridge',
  );
  return otherNetwork === undefined ? null : 'a container on a network of its own';
}

export function containerInspectData(container: Container, machine: Machine): TemplateValue {
  const [path = '', ...args] = container.command;
  const hasStarted = container.startedAtMs !== null;
  return {
    Id: container.id,
    Created: goTimeNano(container.createdAtMs),
    Path: path,
    Args: args,
    State: stateData(container),
    Image: container.imageId,
    ResolvConfPath: hasStarted ? containerFilePath(container, 'resolv.conf') : '',
    HostnamePath: hasStarted ? containerFilePath(container, 'hostname') : '',
    HostsPath: hasStarted ? containerFilePath(container, 'hosts') : '',
    LogPath: hasStarted ? containerFilePath(container, `${container.id}-json.log`) : '',
    Name: `/${container.name}`,
    RestartCount: 0,
    Driver: 'overlayfs',
    Platform: 'linux',
    MountLabel: '',
    ProcessLabel: '',
    AppArmorProfile: '',
    ExecIDs: GO_NIL_LIST,
    HostConfig: hostConfigData(container),
    Storage: { RootFS: { Snapshot: { Name: 'overlayfs' } } },
    Mounts: [],
    Config: configData(container, machine),
    NetworkSettings: networkSettingsData(container, machine),
  };
}

function stateData(container: Container): TemplateValue {
  const isUp = container.status === 'running' || container.status === 'paused';
  return goStruct({
    Status: container.status,
    Running: isUp,
    Paused: container.status === 'paused',
    Restarting: false,
    OOMKilled: false,
    Dead: false,
    Pid: mainProcessPid(container),
    ExitCode: container.exitCode ?? 0,
    Error: '',
    StartedAt: container.startedAtMs === null ? ZERO_TIME : goTimeNano(container.startedAtMs),
    FinishedAt: container.finishedAtMs === null ? ZERO_TIME : goTimeNano(container.finishedAtMs),
    Health: OMITTED_POINTER,
  });
}

function containerFilePath(container: Container, file: string): string {
  return `/var/lib/docker/containers/${container.id}/${file}`;
}

function hostConfigData(container: Container): TemplateValue {
  const memoryBytes = container.limits.memoryBytes ?? 0;
  return {
    Binds: GO_NIL_LIST,
    ContainerIDFile: '',
    LogConfig: { Type: 'json-file', Config: goMap({}) },
    NetworkMode: 'bridge',
    PortBindings: portBindingsData(container),
    RestartPolicy: restartPolicyData(container.restartPolicy),
    AutoRemove: container.isAutoRemoved,
    VolumeDriver: '',
    VolumesFrom: GO_NIL_LIST,
    CapAdd: GO_NIL_LIST,
    CapDrop: GO_NIL_LIST,
    CgroupnsMode: 'private',
    Dns: GO_NIL_LIST,
    DnsOptions: [],
    DnsSearch: [],
    ExtraHosts: GO_NIL_LIST,
    GroupAdd: GO_NIL_LIST,
    IpcMode: 'private',
    Cgroup: '',
    Links: GO_NIL_LIST,
    OomScoreAdj: 0,
    PidMode: '',
    Privileged: false,
    PublishAllPorts: container.publishesAllPorts,
    ReadonlyRootfs: false,
    SecurityOpt: GO_NIL_LIST,
    UTSMode: '',
    UsernsMode: '',
    ShmSize: SHARED_MEMORY_BYTES,
    Runtime: 'runc',
    Isolation: '',
    CpuShares: 0,
    Memory: memoryBytes,
    NanoCpus: Math.round((container.limits.cpus ?? 0) * NANO_CPUS_PER_CPU),
    CgroupParent: '',
    BlkioWeight: 0,
    BlkioWeightDevice: [],
    BlkioDeviceReadBps: [],
    BlkioDeviceWriteBps: [],
    BlkioDeviceReadIOps: [],
    BlkioDeviceWriteIOps: [],
    CpuPeriod: 0,
    CpuQuota: 0,
    CpuRealtimePeriod: 0,
    CpuRealtimeRuntime: 0,
    CpusetCpus: '',
    CpusetMems: '',
    Devices: [],
    DeviceCgroupRules: GO_NIL_LIST,
    DeviceRequests: GO_NIL_LIST,
    MemoryReservation: 0,
    // With only --memory, Docker lets the container use as much swap again.
    MemorySwap: container.limits.memorySwapBytes ?? memoryBytes * 2,
    MemorySwappiness: GO_NIL_POINTER,
    // Recorded as false for a container that never started, and as null once it has.
    OomKillDisable: container.startedAtMs === null ? false : GO_NIL_POINTER,
    PidsLimit: container.limits.pids ?? GO_NIL_POINTER,
    Ulimits: GO_NIL_LIST,
    CpuCount: 0,
    CpuPercent: 0,
    IOMaximumIOps: 0,
    IOMaximumBandwidth: 0,
    MaskedPaths: MASKED_PATHS,
    ReadonlyPaths: READONLY_PATHS,
  };
}

/** What "-p" asked for, by "80/tcp". Ports that "-P" chose are not here. */
function portBindingsData(container: Container): TemplateValue {
  const bindings: Record<string, { HostIp: string; HostPort: string }[]> = {};
  for (const port of container.ports) {
    if (port.binding === null) {
      continue;
    }
    const key = portKey(port.containerPort, port.protocol);
    bindings[key] = [
      ...(bindings[key] ?? []),
      { HostIp: port.binding.hostIp, HostPort: port.binding.hostPort },
    ];
  }
  return goMap(bindings);
}

function restartPolicyData(policy: RestartPolicy): TemplateValue {
  return goStruct({
    Name: policy.kind,
    MaximumRetryCount: policy.kind === 'on-failure' ? (policy.maxRetries ?? 0) : 0,
  });
}

function configData(container: Container, machine: Machine): TemplateValue {
  const image = machine.images[container.imageId];
  const entrypoint = image?.config.entrypoint ?? [];
  const stopSignal = findCatalogueImageById(container.imageId)?.inspect.stopSignal ?? '';
  const exposed = exposedPortsOf(container, machine);
  return {
    Hostname: container.hostname,
    Domainname: '',
    User: container.user,
    AttachStdin: container.isInteractive && !container.isDetached,
    AttachStdout: !container.isDetached,
    AttachStderr: !container.isDetached,
    ExposedPorts: exposed.length === 0 ? OMITTED_MAP : goSet(exposed),
    Tty: container.hasTty,
    OpenStdin: container.isInteractive,
    StdinOnce: container.isInteractive && !container.isDetached,
    Env: Object.entries(container.env).map(([name, value]) => `${name}=${value}`),
    Cmd: container.command.slice(entrypoint.length),
    Image: container.imageReference,
    Volumes: GO_NIL_MAP,
    WorkingDir: container.workingDir,
    Entrypoint: entrypoint.length === 0 ? GO_NIL_LIST : [...entrypoint],
    Labels: goMap(container.labels),
    StopSignal: stopSignal === '' ? OMITTED_TEXT : stopSignal,
  };
}

/** The image's own exposed ports, and every port "-p" published. */
function exposedPortsOf(container: Container, machine: Machine): string[] {
  const fromImage = machine.images[container.imageId]?.config.exposedPorts ?? [];
  const published = container.ports.map((port) => portKey(port.containerPort, port.protocol));
  return [...new Set([...fromImage, ...published])];
}

function networkSettingsData(container: Container, machine: Machine): TemplateValue {
  const isUp = container.status === 'running' || container.status === 'paused';
  const sandboxId = isUp ? createId(container.id, container.startedAtMs ?? 0, 'sandbox') : '';
  return {
    SandboxID: sandboxId,
    SandboxKey: isUp ? `/var/run/docker/netns/${shortenId(sandboxId)}` : '',
    Ports: isUp ? publishedPortsData(container, machine) : goMap({}),
    Networks: networksData(container, machine),
  };
}

/**
 * Each exposed port, with where it is published or null. The simulated host has no
 * IPv6, so a port published on every address shows only 0.0.0.0, not also "::".
 */
function publishedPortsData(container: Container, machine: Machine): TemplateValue {
  const ports: Record<string, TemplateValue> = {};
  for (const key of exposedPortsOf(container, machine)) {
    const published = container.ports.filter(
      (port) => portKey(port.containerPort, port.protocol) === key,
    );
    ports[key] =
      published.length === 0
        ? GO_NIL_LIST
        : published.map((port) => ({ HostIp: port.hostIp, HostPort: String(port.hostPort) }));
  }
  return goMap(ports);
}

function networksData(container: Container, machine: Machine): TemplateValue {
  // A container that never started is not on its network yet, but already names it.
  if (container.endpoints.length === 0) {
    return goMap({ bridge: endpointData(container, null, machine) });
  }
  const networks: Record<string, TemplateValue> = {};
  for (const endpoint of container.endpoints) {
    const name = machine.networks[endpoint.networkId]?.name ?? endpoint.networkId;
    networks[name] = endpointData(container, endpoint, machine);
  }
  return goMap(networks);
}

function endpointData(
  container: Container,
  endpoint: NetworkEndpoint | null,
  machine: Machine,
): TemplateValue {
  const network = endpoint === null ? undefined : machine.networks[endpoint.networkId];
  const aliases = endpoint?.aliases ?? [];
  return {
    IPAMConfig: GO_NIL_POINTER,
    Links: GO_NIL_LIST,
    Aliases: aliases.length === 0 ? GO_NIL_LIST : [...aliases],
    DriverOpts: GO_NIL_MAP,
    GwPriority: 0,
    NetworkID: network?.id ?? '',
    ...addressData(container, endpoint?.ipAddress ?? '', network),
    IPv6Gateway: '',
    GlobalIPv6Address: '',
    GlobalIPv6PrefixLen: 0,
    DNSNames: GO_NIL_LIST,
  };
}

/** A stopped container keeps its network but gives back its address, so these are empty. */
function addressData(
  container: Container,
  ipAddress: string,
  network: Network | undefined,
): Record<string, TemplateValue> {
  if (ipAddress === '' || network === undefined) {
    return { EndpointID: '', Gateway: '', IPAddress: '', MacAddress: '', IPPrefixLen: 0 };
  }
  return {
    EndpointID: createId(container.id, container.startedAtMs ?? 0, 'endpoint'),
    Gateway: network.gateway ?? '',
    IPAddress: ipAddress,
    MacAddress: macAddressOf(container),
    IPPrefixLen: prefixLengthOf(network.subnet),
  };
}

function macAddressOf(container: Container): string {
  const hex = createId(container.id, container.startedAtMs ?? 0, 'mac');
  const bytes: number[] = [];
  for (let index = 0; index < MAC_BYTES; index += 1) {
    bytes.push(Number.parseInt(hex.slice(index * HEX_PER_BYTE, (index + 1) * HEX_PER_BYTE), HEX));
  }
  bytes[0] = ((bytes[0] ?? 0) & LOCAL_MAC_MASK) | LOCAL_MAC_BITS;
  return bytes.map((byte) => byte.toString(HEX).padStart(HEX_PER_BYTE, '0')).join(':');
}

/** "172.17.0.0/16" gives 16. */
function prefixLengthOf(subnet: string | null): number {
  return Number(subnet?.split('/')[1] ?? 0);
}

function portKey(port: number, protocol: string): string {
  return `${String(port)}/${protocol}`;
}

/** Go's RFC 3339 time with nanoseconds, which drops the zeros at the end of the fraction. */
export function goTimeNano(atMs: number): string {
  const iso = new Date(atMs).toISOString();
  return iso.replace(/\.?0+Z$/, 'Z');
}
