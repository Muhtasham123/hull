import { ownEndEvents } from '../commands/docker/container/container-lifecycle';
import { restartEvents } from '../commands/docker/container/container-start';
import { applyEvents } from '../state/apply-event';
import type { MachineEvent } from '../types/events';
import type { Container, Machine } from '../types/machine';

/*
 * Things that happen on their own while the student waits, such as a container
 * running "sleep 5" ending, or Docker starting it again. The store asks for these before
 * each command and once a second; the engine keeps no timers (03-architecture.md,
 * section 6).
 */

interface DueChange {
  kind: 'exit' | 'restart';
  containerId: string;
  atMs: number;
}

/** What "docker exec" ends with when its container ends: its program was killed. */
export const KILLED_WITH_CONTAINER_EXIT_CODE = 137;

/**
 * The events that are due by nowMs, oldest first. Applying them all leaves a valid
 * machine, and asking again at the same time then returns nothing.
 */
export function planElapsedTime(machine: Machine, nowMs: number): MachineEvent[] {
  const events: MachineEvent[] = [];
  let current = machine;
  // One change can bring the next: a container that ended starts again, and ends again.
  for (;;) {
    const due = findNextChange(current);
    if (due === null || due.atMs > nowMs) {
      return events;
    }
    const next =
      due.kind === 'exit'
        ? exitEvents(current, due.containerId)
        : restartEvents(current, due.containerId, due.atMs);
    events.push(...next);
    current = applyEvents(current, next);
  }
}

function findNextChange(machine: Machine): DueChange | null {
  const changes = Object.values(machine.containers).flatMap(changesOf);
  changes.sort(
    (first, second) =>
      first.atMs - second.atMs || first.containerId.localeCompare(second.containerId),
  );
  return changes[0] ?? null;
}

function changesOf(container: Container): DueChange[] {
  const { id: containerId, plannedExit, restarts } = container;
  // A paused process is frozen, so its time does not run out until it is unpaused.
  if (container.status === 'running' && plannedExit !== null) {
    return [{ kind: 'exit', containerId, atMs: plannedExit.atMs }];
  }
  if (container.status === 'restarting' && restarts.nextStartAtMs !== null) {
    return [{ kind: 'restart', containerId, atMs: restarts.nextStartAtMs }];
  }
  return [];
}

function exitEvents(machine: Machine, containerId: string): MachineEvent[] {
  const container = machine.containers[containerId];
  if (container === undefined || container.plannedExit === null) {
    return [];
  }
  // A shell opened inside the container ends with it, and the terminal goes back
  // to the shell before it.
  const openShells = machine.sessions.filter(
    (session) => session.kind === 'container' && session.containerId === containerId,
  );
  const { atMs, exitCode } = container.plannedExit;
  return [
    ...openShells.flatMap((): MachineEvent[] => [
      { type: 'session.closed' },
      { type: 'session.exit-code-set', exitCode: KILLED_WITH_CONTAINER_EXIT_CODE },
    ]),
    ...ownEndEvents(container, atMs, exitCode),
  ];
}
