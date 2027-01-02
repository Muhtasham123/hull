import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { isContainerUp, lookUpContainer } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container, PublishedPort } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { noSuchContainer } from './each-container';

/*
 * "docker port": where each port of a container is published on the host. Texts from
 * docs/real-output/08-containers.md, 01-images-containers-volumes-networks.md and
 * 11-container-tools.md. The simulated host has no IPv6, so the "[::]" lines of the
 * recordings are not printed, as real-output/README.md says.
 */

export const portCommand: CommandDefinition = {
  path: ['docker', 'container', 'port'],
  completes: 'containers',
  aliases: [['docker', 'port']],
  summary: 'List port mappings or a specific mapping for the container',
  usage: 'docker container port CONTAINER [PRIVATE_PORT[/PROTO]]',
  options: [],
  minArguments: 1,
  maxArguments: 2,
  plan: planPort,
};

const PRIVATE_PORT = /^(\d+)(?:\/(tcp|udp))?$/;

function planPort(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const [typed = '', privatePort] = parsed.arguments;
  const builder = new PlanBuilder(context.machine);
  const found = lookUpContainer(context.machine, typed);
  if (found.kind === 'ambiguous') {
    return planUnsupported(
      context.machine,
      `a container ID prefix that fits more than one: ${typed}`,
    );
  }
  if (found.kind === 'missing') {
    return builder.fail(noSuchContainer(typed), 1);
  }
  const container = found.value;
  // A stopped container gave its ports back, so it has none to show.
  const ports = isContainerUp(container) ? container.ports : [];
  if (privatePort === undefined) {
    const lines = sortPorts(ports).map((port) => `${portKey(port)} -> ${hostAddress(port)}`);
    return answer(builder, container, lines);
  }
  const match = PRIVATE_PORT.exec(privatePort);
  if (match === null) {
    return planUnsupported(context.machine, `docker port ${typed} ${privatePort}`);
  }
  const wanted = `${match[1] ?? ''}/${match[2] ?? 'tcp'}`;
  const lines = sortPorts(ports.filter((port) => portKey(port) === wanted)).map(hostAddress);
  if (lines.length === 0) {
    return builder.fail(`no public port '${privatePort}' published for ${typed}`, 1);
  }
  return answer(builder, container, lines);
}

function answer(builder: PlanBuilder, container: Container, lines: string[]): CommandPlan {
  builder.addStep({
    title: 'Read the published ports',
    narration:
      lines.length === 0
        ? `${container.name} has no port published on the host.`
        : 'Each line is a port of the container and the host address that leads to it.',
    events: [
      { type: 'trace.api-request', method: 'GET', path: `/containers/${container.name}/json` },
    ],
    output: lines.map((line) => createLine(line)),
    durationMs: 100,
  });
  return builder.succeed();
}

/**
 * Docker sorts the lines the way people read numbers, so 53/udp comes before 80/tcp
 * and 443/tcp, as "docker port multi" shows in 11-container-tools.md.
 */
function sortPorts(ports: readonly PublishedPort[]): PublishedPort[] {
  return [...ports].sort(
    (first, second) =>
      first.containerPort - second.containerPort ||
      first.protocol.localeCompare(second.protocol) ||
      first.hostIp.localeCompare(second.hostIp) ||
      first.hostPort - second.hostPort,
  );
}

function portKey(port: PublishedPort): string {
  return `${String(port.containerPort)}/${port.protocol}`;
}

function hostAddress(port: PublishedPort): string {
  return `${port.hostIp}:${String(port.hostPort)}`;
}
