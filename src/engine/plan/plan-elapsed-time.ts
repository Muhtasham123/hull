import type { MachineEvent } from '../types/events';
import type { Container, Machine, PlannedExit } from '../types/machine';

/*
 * Things that happen on their own while the student waits, such as a container
 * running "sleep 5" ending. The store asks for these before each command and once a
 * second; the engine keeps no timers (03-architecture.md, section 6).
 */

interface DueExit {
  container: Container;
  plannedExit: PlannedExit;
}

/**
 * The events that are due by nowMs, oldest first. Applying them all leaves a valid
 * machine, and asking again at the same time then returns nothing.
 */
export function planElapsedTime(machine: Machine, nowMs: number): MachineEvent[] {
  return findDueExits(machine, nowMs).flatMap((due) => exitEvents(machine, due));
}

function findDueExits(machine: Machine, nowMs: number): DueExit[] {
  const dueExits: DueExit[] = [];
  for (const container of Object.values(machine.containers)) {
    // A paused process is frozen, so its time does not run out until it is unpaused.
    const { plannedExit } = container;
    if (container.status !== 'running' || plannedExit === null || plannedExit.atMs > nowMs) {
      continue;
    }
    dueExits.push({ container, plannedExit });
  }
  return dueExits.sort(
    (first, second) =>
      first.plannedExit.atMs - second.plannedExit.atMs ||
      first.container.id.localeCompare(second.container.id),
  );
}

function exitEvents(machine: Machine, due: DueExit): MachineEvent[] {
  const { container, plannedExit } = due;
  // A shell opened inside the container ends with it, and the terminal goes back
  // to the shell before it.
  const openShells = machine.sessions.filter(
    (session) => session.kind === 'container' && session.containerId === container.id,
  );
  const events: MachineEvent[] = openShells.map(() => ({ type: 'session.closed' }));
  events.push({
    type: 'container.exited',
    containerId: container.id,
    atMs: plannedExit.atMs,
    exitCode: plannedExit.exitCode,
  });
  if (container.isAutoRemoved) {
    events.push({ type: 'container.removed', containerId: container.id });
  }
  return events;
}
