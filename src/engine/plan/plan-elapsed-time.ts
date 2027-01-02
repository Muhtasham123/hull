import { ownEndEvents } from '../commands/docker/container/container-lifecycle';
import { planLoopRound, restartEvents } from '../commands/docker/container/container-start';
import { planHealthCheck } from '../behaviours/health-checks';
import { applyEvents } from '../state/apply-event';
import { healthcheckRulesOf } from '../state/health-events';
import type { MachineEvent } from '../types/events';
import type { Container, Machine } from '../types/machine';

/*
 * Things that happen on their own while the student waits, such as a container
 * running "sleep 5" ending, or Docker starting it again. The store asks for these before
 * each command and once a second; the engine keeps no timers (03-architecture.md,
 * section 6).
 */

interface DueChange {
  kind: 'exit' | 'restart' | 'round' | 'health-check';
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
    const next = eventsOf(due, current, nowMs);
    events.push(...next);
    current = applyEvents(current, next);
  }
}

function eventsOf(due: DueChange, machine: Machine, nowMs: number): MachineEvent[] {
  switch (due.kind) {
    case 'exit':
      return exitEvents(machine, due.containerId);
    case 'restart':
      return restartEvents(machine, due.containerId, due.atMs);
    case 'health-check':
      return healthEvents(machine, due.containerId, due.atMs, nowMs);
    case 'round':
      return loopEvents(machine, due.containerId, due.atMs, nowMs);
  }
}

/**
 * A student who comes back after hours would wait for thousands of rounds of an endless loop.
 * Only the newest ones are played, as if the computer had slept until then.
 */
const MOST_ROUNDS_AT_ONCE = 300;

function loopEvents(
  machine: Machine,
  containerId: string,
  atMs: number,
  nowMs: number,
): MachineEvent[] {
  const { events, roundMs } = planLoopRound(machine, containerId, atMs);
  const roundsBehind = Math.floor((nowMs - atMs) / roundMs);
  if (roundsBehind <= MOST_ROUNDS_AT_ONCE) {
    return events;
  }
  const nextRoundAtMs = atMs + (roundsBehind - MOST_ROUNDS_AT_ONCE) * roundMs;
  return [{ type: 'container.round-planned', containerId, atMs, nextRoundAtMs }];
}

/** Enough for the log of "docker inspect" and for any usual number of retries. */
const MOST_CHECKS_AT_ONCE = 20;

/** After a long absence only the last checks are made, as for the rounds of a loop. */
function healthEvents(
  machine: Machine,
  containerId: string,
  atMs: number,
  nowMs: number,
): MachineEvent[] {
  const container = machine.containers[containerId];
  const intervalMs = container === undefined ? null : healthcheckRulesOf(container)?.intervalMs;
  if (container === undefined || intervalMs === undefined || intervalMs === null) {
    return [];
  }
  const checksBehind = Math.floor((nowMs - atMs) / intervalMs);
  if (checksBehind <= MOST_CHECKS_AT_ONCE) {
    return planHealthCheck(machine, containerId, atMs);
  }
  const { failingStreak } = container.healthChecks;
  const nextAtMs = atMs + (checksBehind - MOST_CHECKS_AT_ONCE) * intervalMs;
  return [{ type: 'container.health-checked', containerId, probe: null, failingStreak, nextAtMs }];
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
  const { nextAtMs } = container.healthChecks;
  const isChecked = container.status === 'running' && nextAtMs !== null;
  return [
    ...mainProcessChangesOf(container),
    ...(isChecked
      ? [{ kind: 'health-check' as const, containerId: container.id, atMs: nextAtMs }]
      : []),
  ];
}

function mainProcessChangesOf(container: Container): DueChange[] {
  const { id: containerId, plannedExit, restarts } = container;
  // A paused process is frozen, so its time does not run out until it is unpaused.
  if (container.status === 'running' && plannedExit !== null) {
    return [{ kind: 'exit', containerId, atMs: plannedExit.atMs }];
  }
  if (container.status === 'running' && container.nextRoundAtMs !== null) {
    return [{ kind: 'round', containerId, atMs: container.nextRoundAtMs }];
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
  const { atMs, exitCode, isOutOfMemory } = container.plannedExit;
  return [
    ...openShells.flatMap((): MachineEvent[] => [
      { type: 'session.closed' },
      { type: 'session.exit-code-set', exitCode: KILLED_WITH_CONTAINER_EXIT_CODE },
    ]),
    ...(isOutOfMemory === true
      ? [{ type: 'container.memory-exhausted' as const, containerId }]
      : []),
    ...ownEndEvents(container, atMs, exitCode),
  ];
}
