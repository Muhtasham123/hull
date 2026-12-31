import { HOST_KERNEL } from '../../../behaviours/host-kernel';
import { createId } from '../../../format/id';
import { formatBinarySize } from '../../../format/size';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import type { CommandContext, CommandDefinition } from '../../../types/command';
import type { Machine } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { HOST_CPUS, HOST_MEMORY_BYTES } from '../container/container-options';

/*
 * "docker info" and "docker system info", copied from
 * docs/real-output/04-registry-and-errors.md. The counts come from the machine. CPUs,
 * memory and the computer's name are the simulated host's, from 08-simulator-spec.md,
 * section 11; the engine ID is made from the machine's seed. Everything else, such as
 * the kernel and cgroup v1 with its warning, is the recorded computer's. The warning
 * goes to stderr, after the empty line that ends stdout.
 */

export const infoCommand: CommandDefinition = {
  path: ['docker', 'system', 'info'],
  aliases: [['docker', 'info']],
  summary: 'Display system-wide information',
  usage: 'docker system info [OPTIONS]',
  options: [],
  minArguments: 0,
  maxArguments: 0,
  plan: planInfo,
};

const HOST_NAME = 'hull';
const CGROUP_WARNING =
  'WARNING: Support for cgroup v1 is deprecated and planned to be removed by no later than May 2029 (https://github.com/moby/moby/issues/51111)';

function planInfo(_parsed: unknown, context: CommandContext): CommandPlan {
  const { machine } = context;
  const builder = new PlanBuilder(machine);
  builder.addStep({
    title: 'Ask the engine about itself',
    narration:
      'The daemon reports how many containers and images it holds, how it stores them and what the computer has.',
    events: [{ type: 'trace.api-request', method: 'GET', path: '/info' }],
    output: [
      ...infoLines(machine).map((line) => createLine(line)),
      createLine(CGROUP_WARNING, 'warning', 'stderr'),
    ],
  });
  return builder.succeed();
}

function infoLines(machine: Machine): string[] {
  const containers = Object.values(machine.containers);
  const running = containers.filter(
    (container) => container.status === 'running' || container.status === 'restarting',
  ).length;
  const paused = containers.filter((container) => container.status === 'paused').length;
  return [
    'Client: Docker Engine - Community',
    ' Version:    29.10.2',
    ' Context:    default',
    ' Debug Mode: false',
    ' Plugins:',
    '  buildx: Docker Buildx (Docker Inc.)',
    '    Version:  v0.39.1',
    '    Path:     /usr/libexec/docker/cli-plugins/docker-buildx',
    '  compose: Docker Compose (Docker Inc.)',
    '    Version:  v5.8.1',
    '    Path:     /usr/libexec/docker/cli-plugins/docker-compose',
    '',
    'Server:',
    ` Containers: ${String(containers.length)}`,
    `  Running: ${String(running)}`,
    `  Paused: ${String(paused)}`,
    `  Stopped: ${String(containers.length - running - paused)}`,
    ` Images: ${String(Object.keys(machine.images).length)}`,
    ' Server Version: 29.10.2',
    ' Storage Driver: overlayfs',
    '  driver-type: io.containerd.snapshotter.v1',
    ' Logging Driver: json-file',
    ' Cgroup Driver: cgroupfs',
    ' Cgroup Version: 1',
    ' Plugins:',
    '  Volume: local',
    '  Network: bridge host ipvlan macvlan null overlay',
    '  Log: awslogs fluentd gcplogs gelf journald json-file local splunk syslog',
    ' CDI spec directories:',
    '  /etc/cdi',
    '  /var/run/cdi',
    ' Swarm: inactive',
    ' Runtimes: io.containerd.runc.v2 runc',
    ' Default Runtime: runc',
    ' Init Binary: docker-init',
    ' containerd version: 4c315d1b6e22360ebab31214e9e4302f503988df',
    ' runc version: v1.5.3-0-g46365c62',
    ' init version: de40ad0',
    ' Security Options:',
    '  seccomp',
    '   Profile: builtin',
    ` Kernel Version: ${HOST_KERNEL.release}`,
    ' Operating System: Ubuntu 24.04.5 LTS',
    ' OSType: linux',
    ' Architecture: x86_64',
    ` CPUs: ${String(HOST_CPUS)}`,
    ` Total Memory: ${formatBinarySize(HOST_MEMORY_BYTES)}`,
    ` Name: ${HOST_NAME}`,
    ` ID: ${engineId(machine.seed)}`,
    ' Docker Root Dir: /var/lib/docker',
    ' Debug Mode: false',
    ' Experimental: false',
    ' Insecure Registries:',
    '  127.0.0.0/8',
    '  ::1/128',
    ' Live Restore Enabled: false',
    ' Firewall Backend: iptables',
    '  EnableUserlandProxy: true',
    '  UserlandProxyPath: /usr/bin/docker-proxy',
    '',
  ];
}

/** A random-looking UUID, such as "0801831b-4831-4cd6-a416-20e9271d1566", that stays the same for the machine. */
function engineId(seed: string): string {
  const hex = createId(seed, 0, 'engine-id');
  // Docker makes a version 4 UUID: "4" starts the third group, "8" to "b" the fourth.
  const variant = '89ab'[Number.parseInt(hex.charAt(16), 16) % 4] ?? '8';
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `${variant}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}
