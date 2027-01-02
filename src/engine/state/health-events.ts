import type { Container, Healthcheck, HealthProbe } from '../types/machine';

/*
 * What the health check of a container changes in it. The times are Docker's own defaults,
 * which count where the Dockerfile sets none. Recorded in docs/real-output/26-built-images.md.
 */

const DEFAULT_INTERVAL_MS = 30_000;
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_RETRIES = 3;
/** How often Docker looks during the start period, until the first check succeeds. */
const START_INTERVAL_MS = 5_000;
/** "docker inspect" shows no more than this. */
const KEPT_PROBES = 5;

export interface HealthcheckRules {
  intervalMs: number;
  timeoutMs: number;
  retries: number;
  startPeriodMs: number;
}

/** Null when the container has no health check, or HEALTHCHECK NONE turned it off. */
export function healthcheckRulesOf({
  healthcheck,
}: Pick<Container, 'healthcheck'>): HealthcheckRules | null {
  if (healthcheck === null || isTurnedOff(healthcheck)) {
    return null;
  }
  return {
    intervalMs: healthcheck.intervalMs || DEFAULT_INTERVAL_MS,
    timeoutMs: healthcheck.timeoutMs || DEFAULT_TIMEOUT_MS,
    retries: healthcheck.retries || DEFAULT_RETRIES,
    startPeriodMs: healthcheck.startPeriodMs,
  };
}

function isTurnedOff({ test }: Healthcheck): boolean {
  return test.length === 0 || test[0] === 'NONE';
}

/** A failed check does not count yet while the program may still be starting. */
export function isInStartPeriod(container: Container, atMs: number): boolean {
  const startPeriodMs = healthcheckRulesOf(container)?.startPeriodMs ?? 0;
  const startedAtMs = container.startedAtMs ?? atMs;
  return container.health === 'starting' && atMs - startedAtMs < startPeriodMs;
}

/** When Docker looks again after "fromMs". Null without a health check. */
export function nextCheckAtMs(container: Container, fromMs: number): number | null {
  const rules = healthcheckRulesOf(container);
  if (rules === null) {
    return null;
  }
  return fromMs + (isInStartPeriod(container, fromMs) ? START_INTERVAL_MS : rules.intervalMs);
}

/** Each start begins with "starting". The results of the run before stay in the list. */
export function startHealthChecks(container: Container, atMs: number): void {
  if (healthcheckRulesOf(container) === null) {
    return;
  }
  container.health = 'starting';
  container.healthChecks.failingStreak = 0;
  container.healthChecks.nextAtMs = nextCheckAtMs(container, atMs);
}

/** Docker calls a container that had a health check "unhealthy" once it has stopped. */
export function endHealthChecks(container: Container): void {
  if (container.health !== 'none') {
    container.health = 'unhealthy';
  }
  container.healthChecks.nextAtMs = null;
}

export function noteHealthCheck(
  container: Container,
  check: { probe: HealthProbe | null; failingStreak: number; nextAtMs: number | null },
): void {
  const { probe, failingStreak, nextAtMs } = check;
  const log = probe === null ? [] : [probe];
  container.healthChecks = {
    failingStreak,
    nextAtMs,
    log: [...container.healthChecks.log, ...log].slice(-KEPT_PROBES),
  };
}
