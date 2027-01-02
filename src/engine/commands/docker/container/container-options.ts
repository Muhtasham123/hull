import { hostFileView, lookUp } from '../../../files/file-view';
import { resolvePath } from '../../../files/paths';
import type { OptionDefinition, ParsedCommand } from '../../../types/command';
import type {
  Container,
  Machine,
  PortBinding,
  PublishedPort,
  RestartPolicy,
} from '../../../types/machine';

/*
 * The options of "docker run" and "docker create", read into the container the
 * student asked for. Error texts come from docs/real-output/06-help-and-flags.md and
 * 04-registry-and-errors.md.
 */

export const CONTAINER_OPTIONS: readonly OptionDefinition[] = [
  { name: 'name', kind: 'text', description: 'Assign a name to the container' },
  { name: 'rm', kind: 'flag', description: 'Automatically remove the container when it exits' },
  { name: 'interactive', shortName: 'i', kind: 'flag', description: 'Keep STDIN open' },
  { name: 'tty', shortName: 't', kind: 'flag', description: 'Allocate a pseudo-TTY' },
  { name: 'publish', shortName: 'p', kind: 'list', description: 'Publish a port' },
  { name: 'publish-all', shortName: 'P', kind: 'flag', description: 'Publish all exposed ports' },
  { name: 'env', shortName: 'e', kind: 'list', description: 'Set environment variables' },
  {
    name: 'env-file',
    kind: 'list',
    description: 'Read in a file of environment variables',
    completes: 'files',
  },
  { name: 'workdir', shortName: 'w', kind: 'text', description: 'Working directory' },
  { name: 'user', shortName: 'u', kind: 'text', description: 'Username or UID' },
  { name: 'hostname', kind: 'text', description: 'Container host name' },
  { name: 'label', shortName: 'l', kind: 'list', description: 'Set meta data' },
  { name: 'memory', shortName: 'm', kind: 'size', description: 'Memory limit' },
  { name: 'cpus', kind: 'decimal', description: 'Number of CPUs' },
  { name: 'pids-limit', kind: 'number', description: 'Tune container pids limit' },
  { name: 'restart', kind: 'text', description: 'Restart policy' },
  { name: 'pull', kind: 'text', description: 'Pull image before running' },
  { name: 'entrypoint', kind: 'text', description: 'Overwrite the default ENTRYPOINT' },
  { name: 'no-healthcheck', kind: 'flag', description: 'Disable any HEALTHCHECK' },
];

export const RUN_OPTIONS: readonly OptionDefinition[] = [
  { name: 'detach', shortName: 'd', kind: 'flag', description: 'Run container in background' },
  ...CONTAINER_OPTIONS,
];

/** The simulated host, from 08-simulator-spec.md section 11. */
export const HOST_CPUS = 4;
/** The simulated host's memory, from 08-simulator-spec.md, section 11. */
export const HOST_MEMORY_BYTES = 8 * 1024 ** 3;
export const MINIMUM_MEMORY_BYTES = 6 * 1024 * 1024;
const PULL_POLICIES = ['always', 'missing', 'never'] as const;

export type PullPolicy = (typeof PULL_POLICIES)[number];

export interface PortRequest {
  hostIp: string;
  /** Null when Docker picks a free port, as for "-p 80". */
  hostPort: number | null;
  containerPort: number;
  protocol: 'tcp' | 'udp';
  /** What was typed, for "docker inspect". Null for a port that "-P" adds. */
  binding: PortBinding | null;
}

export interface ContainerRequest {
  imageText: string;
  /** The words after the image: the command, or empty for the image's own. */
  commandWords: string[];
  name: string | null;
  isDetached: boolean;
  isInteractive: boolean;
  hasTty: boolean;
  isAutoRemoved: boolean;
  ports: PortRequest[];
  publishesAll: boolean;
  env: Record<string, string>;
  workingDir: string | null;
  user: string | null;
  hostname: string | null;
  labels: Record<string, string>;
  memoryBytes: number | null;
  cpus: number | null;
  pidsLimit: number | null;
  restartPolicy: RestartPolicy;
  pull: PullPolicy;
  /** Null without --entrypoint. Empty text takes the image's own away. */
  entrypoint: string | null;
  hasHealthcheck: boolean;
}

export type RequestReading =
  | { kind: 'request'; request: ContainerRequest }
  /** Found by the docker command itself, printed after "docker: ". */
  | { kind: 'client-error'; message: string }
  /** Found by the daemon, printed after "docker: Error response from daemon: ". */
  | { kind: 'daemon-error'; message: string }
  | { kind: 'unsupported'; what: string };

class ReadingStop extends Error {
  constructor(readonly reading: Exclude<RequestReading, { kind: 'request' }>) {
    super(reading.kind);
  }
}

export function readContainerRequest(parsed: ParsedCommand, machine: Machine): RequestReading {
  try {
    return { kind: 'request', request: buildRequest(parsed, machine) };
  } catch (error) {
    if (error instanceof ReadingStop) {
      return error.reading;
    }
    throw error;
  }
}

function buildRequest(parsed: ParsedCommand, machine: Machine): ContainerRequest {
  const { options } = parsed;
  const [imageText = '', ...commandWords] = parsed.arguments;
  const restartPolicy = readRestartPolicy(textOption(options['restart']));
  if (restartPolicy.kind !== 'no' && options['rm'] === true) {
    throw new ReadingStop({
      kind: 'client-error',
      message: 'conflicting options: cannot specify both --restart and --rm',
    });
  }
  return {
    imageText,
    commandWords,
    name: textOption(options['name']),
    isDetached: options['detach'] === true,
    isInteractive: options['interactive'] === true,
    hasTty: options['tty'] === true,
    isAutoRemoved: options['rm'] === true,
    ports: listOption(options['publish']).map(readPort),
    publishesAll: options['publish-all'] === true,
    env: readEnvironment(options, machine),
    workingDir: textOption(options['workdir']),
    user: textOption(options['user']),
    hostname: textOption(options['hostname']),
    labels: readLabels(listOption(options['label'])),
    memoryBytes: readMemory(options['memory']),
    cpus: readCpus(options['cpus']),
    pidsLimit: typeof options['pids-limit'] === 'number' ? options['pids-limit'] : null,
    restartPolicy,
    pull: readPullPolicy(textOption(options['pull'])),
    entrypoint: textOption(options['entrypoint']),
    hasHealthcheck: options['no-healthcheck'] !== true,
  };
}

type OptionValues = ParsedCommand['options'];

function textOption(value: OptionValues[string] | undefined): string | null {
  return typeof value === 'string' ? value : null;
}

function listOption(value: OptionValues[string] | undefined): readonly string[] {
  return Array.isArray(value) ? value : [];
}

/** "-p" in the forms "80", "8080:80", "127.0.0.1:8080:80", each with an optional "/udp". */
function readPort(text: string): PortRequest {
  const [address = '', protocolText = 'tcp', ...extra] = text.split('/');
  if (extra.length > 0 || (protocolText !== 'tcp' && protocolText !== 'udp')) {
    throw new ReadingStop({ kind: 'unsupported', what: `-p ${text}` });
  }
  const { ipText, hostText, containerText } = splitPortParts(address);
  if (containerText.includes('-') || hostText.includes('-')) {
    throw new ReadingStop({ kind: 'unsupported', what: `port ranges such as -p ${text}` });
  }
  return {
    hostIp: ipText === '' ? '0.0.0.0' : ipText,
    hostPort: hostText === '' ? null : readPortNumber(hostText, 'hostPort'),
    containerPort: readPortNumber(containerText, 'containerPort'),
    protocol: protocolText,
    binding: { hostIp: ipText, hostPort: hostText },
  };
}

/** "127.0.0.1:8080:80": the last part is the container's port, the one before the host's. */
function splitPortParts(address: string) {
  const parts = address.split(':');
  const ipText = parts.length >= 3 ? parts.slice(0, -2).join(':') : '';
  if (ipText !== '' && !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ipText)) {
    throw new ReadingStop({ kind: 'client-error', message: `invalid IP address: ${ipText}` });
  }
  return {
    ipText,
    hostText: parts.length >= 2 ? (parts.at(-2) ?? '') : '',
    containerText: parts.at(-1) ?? '',
  };
}

const HIGHEST_PORT = 65535;

function readPortNumber(text: string, role: 'hostPort' | 'containerPort'): number {
  const value = Number(text);
  if (!/^\d+$/.test(text) || value > HIGHEST_PORT || (role === 'containerPort' && value === 0)) {
    throw new ReadingStop({ kind: 'client-error', message: `invalid ${role}: ${text}` });
  }
  return value;
}

/** "-e NAME=value", or "-e NAME" to pass on the host's value, left out when it has none. */
function readEnvironment(options: OptionValues, machine: Machine): Record<string, string> {
  const environment: Record<string, string> = {};
  for (const path of listOption(options['env-file'])) {
    Object.assign(environment, readEnvFile(path, machine));
  }
  return { ...environment, ...readEnvironmentList(listOption(options['env']), machine) };
}

/** The "-e" values of "docker run" and "docker exec", in the order they were typed. */
export function readEnvironmentList(
  entries: readonly string[],
  machine: Machine,
): Record<string, string> {
  const environment: Record<string, string> = {};
  const hostEnvironment = machine.sessions[0].env;
  for (const entry of entries) {
    const separator = entry.indexOf('=');
    if (separator !== -1) {
      environment[entry.slice(0, separator)] = entry.slice(separator + 1);
      continue;
    }
    const hostValue = hostEnvironment[entry];
    if (hostValue !== undefined) {
      environment[entry] = hostValue;
    }
  }
  return environment;
}

function readEnvFile(path: string, machine: Machine): Record<string, string> {
  const host = machine.sessions[0];
  const absolutePath = resolvePath(
    path,
    host.currentDirectory,
    host.env['HOME'] ?? '/home/student',
  );
  const found = lookUp(hostFileView(machine), absolutePath);
  if (found.kind === 'missing') {
    throw new ReadingStop({
      kind: 'client-error',
      message: `--env-file: open ${path}: no such file or directory`,
    });
  }
  if (found.kind !== 'found' || found.entry.kind !== 'file' || found.entry.content === null) {
    throw new ReadingStop({ kind: 'unsupported', what: `--env-file ${path}` });
  }
  const environment: Record<string, string> = {};
  for (const line of found.entry.content.split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }
    const separator = trimmed.indexOf('=');
    if (separator === -1) {
      throw new ReadingStop({ kind: 'unsupported', what: `the line "${trimmed}" in ${path}` });
    }
    environment[trimmed.slice(0, separator)] = trimmed.slice(separator + 1);
  }
  return environment;
}

function readLabels(entries: readonly string[]): Record<string, string> {
  const labels: Record<string, string> = {};
  for (const entry of entries) {
    const separator = entry.indexOf('=');
    labels[separator === -1 ? entry : entry.slice(0, separator)] =
      separator === -1 ? '' : entry.slice(separator + 1);
  }
  return labels;
}

function readMemory(value: OptionValues[string] | undefined): number | null {
  if (typeof value !== 'number') {
    return null;
  }
  if (value > 0 && value < MINIMUM_MEMORY_BYTES) {
    throw new ReadingStop({ kind: 'daemon-error', message: 'Minimum memory limit allowed is 6MB' });
  }
  return value;
}

/** The message names the CPUs of the simulated host, which has 4. */
function readCpus(value: OptionValues[string] | undefined): number | null {
  if (typeof value !== 'number') {
    return null;
  }
  if (value < 0.01 || value > HOST_CPUS) {
    const count = String(HOST_CPUS);
    throw new ReadingStop({
      kind: 'daemon-error',
      message: `range of CPUs is from 0.01 to ${count}.00, as there are only ${count} CPUs available`,
    });
  }
  return value;
}

/** A restart policy as "docker update --restart" reads it, or the error Docker gives. */
export function parseRestartPolicy(
  text: string,
):
  | { kind: 'policy'; policy: RestartPolicy }
  | { kind: 'daemon-error' | 'client-error'; message: string } {
  try {
    return { kind: 'policy', policy: readRestartPolicy(text) };
  } catch (error) {
    if (error instanceof ReadingStop && error.reading.kind !== 'unsupported') {
      return { kind: error.reading.kind, message: error.reading.message };
    }
    throw error;
  }
}

function readRestartPolicy(text: string | null): RestartPolicy {
  if (text === null || text === 'no') {
    return { kind: 'no' };
  }
  if (text === 'always' || text === 'unless-stopped') {
    return { kind: text };
  }
  const [policy, retries, ...extra] = text.split(':');
  if (policy !== 'on-failure') {
    throw new ReadingStop({
      kind: 'daemon-error',
      message: `invalid restart policy: unknown policy '${text}'; use one of 'no', 'always', 'on-failure', or 'unless-stopped'`,
    });
  }
  if (retries === undefined) {
    return { kind: 'on-failure', maxRetries: null };
  }
  if (extra.length > 0 || !/^\d+$/.test(retries)) {
    throw new ReadingStop({
      kind: 'client-error',
      message: 'invalid restart policy format: maximum retry count must be an integer',
    });
  }
  return { kind: 'on-failure', maxRetries: Number(retries) };
}

function readPullPolicy(text: string | null): PullPolicy {
  if (text === null) {
    return 'missing';
  }
  const policy = PULL_POLICIES.find((candidate) => candidate === text);
  if (policy === undefined) {
    throw new ReadingStop({
      kind: 'client-error',
      message: `invalid pull option: '${text}': must be one of "always", "missing" or "never"`,
    });
  }
  return policy;
}

/** Published ports as they will be stored, with free host ports filled in. */
export function choosePorts(
  requests: readonly PortRequest[],
  exposedPorts: readonly string[],
  publishesAll: boolean,
  containers: readonly Container[],
): PublishedPort[] {
  const wanted: PortRequest[] = [...requests];
  if (publishesAll) {
    wanted.push(...portsOfPublishAll(requests, exposedPorts));
  }
  // TCP and UDP have port numbers of their own.
  const used = new Set(containers.flatMap(({ ports }) => ports.map(portAndProtocol)));
  return wanted.map((request) => {
    const hostPort = request.hostPort ?? firstFreePort(used, request.protocol);
    const port = { ...request, hostPort };
    used.add(portAndProtocol(port));
    return port;
  });
}

/** "-P" publishes each exposed port that "-p" did not already publish. */
function portsOfPublishAll(
  requests: readonly PortRequest[],
  exposedPorts: readonly string[],
): PortRequest[] {
  const added: PortRequest[] = [];
  for (const exposed of exposedPorts) {
    const [port = '', protocolText = 'tcp'] = exposed.split('/');
    const containerPort = Number(port);
    const protocol = protocolText === 'udp' ? 'udp' : 'tcp';
    const isRequested = requests.some(
      (request) => request.containerPort === containerPort && request.protocol === protocol,
    );
    if (!isRequested) {
      added.push({ hostIp: '0.0.0.0', hostPort: null, containerPort, protocol, binding: null });
    }
  }
  return added;
}

/** Docker hands out free ports from 32768 up, as "docker port pub" shows. */
const FIRST_EPHEMERAL_PORT = 32768;

function portAndProtocol(port: Pick<PublishedPort, 'hostPort' | 'protocol'>): string {
  return `${String(port.hostPort)}/${port.protocol}`;
}

function firstFreePort(used: ReadonlySet<string>, protocol: PublishedPort['protocol']): number {
  let port = FIRST_EPHEMERAL_PORT;
  while (used.has(portAndProtocol({ hostPort: port, protocol }))) {
    port += 1;
  }
  return port;
}
