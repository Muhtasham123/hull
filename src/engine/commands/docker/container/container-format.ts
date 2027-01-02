import { formatAge, formatDuration } from '../../../format/age';
import { shortenId } from '../../../format/id';
import { shortenWithEllipsis } from '../../../format/table';
import { findImageOf, lookUpImage } from '../../../state/selectors';
import type { Container, Machine } from '../../../types/machine';

/*
 * How Docker shows a container in "docker ps" and similar lists. The forms are
 * copied from docs/real-output/01-images-containers-volumes-networks.md and
 * 08-containers.md.
 */

/** COMMAND is cut to 20 characters, including the "…". */
const COMMAND_WIDTH = 20;

/** The name it was started from, or the image's ID once that name is gone or moved. */
export function imageCell(container: Container, machine: Machine, isTruncated: boolean): string {
  const named = lookUpImage(machine, container.imageReference);
  if (named.kind === 'found' && named.value.id === container.imageId) {
    return container.imageReference;
  }
  return isTruncated ? shortenId(container.imageId) : container.imageId;
}

/** The command line, with a word that holds spaces in single quotes: sh -c 'exit 3'. */
export function commandLine(container: Container): string {
  return container.command.map((word) => (word.includes(' ') ? `'${word}'` : word)).join(' ');
}

export function commandCell(container: Container, isTruncated: boolean): string {
  const text = commandLine(container);
  return JSON.stringify(isTruncated ? shortenWithEllipsis(text, COMMAND_WIDTH) : text);
}

export function statusText(container: Container, nowMs: number): string {
  switch (container.status) {
    case 'created':
      return 'Created';
    case 'running':
      return `Up ${formatDuration(nowMs - (container.startedAtMs ?? nowMs))}${healthText(container)}`;
    case 'paused':
      return `Up ${formatDuration(nowMs - (container.startedAtMs ?? nowMs))} (Paused)`;
    case 'restarting':
      return `Restarting ${describeExit(container, nowMs)}`;
    case 'exited':
      return `Exited ${describeExit(container, nowMs)}`;
    case 'dead':
      return 'Dead';
  }
}

/** " (healthy)", and nothing for a container without a health check. */
function healthText({ health }: Container): string {
  switch (health) {
    case 'none':
      return '';
    case 'starting':
      return ' (health: starting)';
    case 'healthy':
    case 'unhealthy':
      return ` (${health})`;
  }
}

/** "(3) 5 seconds ago": the exit code and when the process ended. */
function describeExit(container: Container, nowMs: number): string {
  const endedAtMs = container.finishedAtMs ?? nowMs;
  return `(${String(container.exitCode ?? 0)}) ${formatAge(endedAtMs, nowMs)}`;
}

/** The "state" of --format and filters: created, running, paused, exited... */
export function stateText(container: Container): string {
  return container.status;
}

/**
 * Published ports such as "0.0.0.0:8080->80/tcp", and exposed ports nobody published,
 * such as "5432/tcp". A container that is not running shows none.
 */
export function portsText(container: Container, machine: Machine): string {
  if (container.status !== 'running' && container.status !== 'paused') {
    return '';
  }
  const published = container.ports.map(
    (port) =>
      `${port.hostIp}:${String(port.hostPort)}->${String(port.containerPort)}/${port.protocol}`,
  );
  const exposed = findImageOf(machine, container)?.config.exposedPorts ?? [];
  const unpublished = exposed.filter(
    (exposedPort) =>
      !container.ports.some(
        (port) => `${String(port.containerPort)}/${port.protocol}` === exposedPort,
      ),
  );
  return [...published, ...unpublished].sort().join(', ');
}

/** "2026-12-27 20:38:00 +0000 UTC", as Go prints a time. */
export function goTime(atMs: number): string {
  const iso = new Date(Math.floor(atMs / 1000) * 1000).toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)} +0000 UTC`;
}
