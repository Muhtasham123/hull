import type { Container } from '../types/machine';

/*
 * When Docker starts a container again after its main process ended, and how long it
 * waits. Measured in docs/real-output/14-starting-and-stopping.md.
 */

const FIRST_WAIT_MS = 100;
const LONGEST_WAIT_MS = 60_000;
/** A process that ran for longer than this is healthy again, so the waits start over. */
const HEALTHY_RUN_MS = 10_000;
/** Setting up the container and starting the process takes this long after the wait. */
const START_AGAIN_MS = 400;

export interface NextStart {
  waitMs: number;
  nextStartAtMs: number;
}

/**
 * The next start of a container whose main process ends at atMs by itself. Null when its
 * policy leaves it stopped. "docker stop" and "docker kill" do not ask the policy.
 */
export function planNextStart(
  container: Container,
  atMs: number,
  exitCode: number,
): NextStart | null {
  if (!restartsAfter(container, exitCode)) {
    return null;
  }
  const ranForMs = atMs - (container.startedAtMs ?? atMs);
  const { waitMs: lastWaitMs } = container.restarts;
  const isFirstWait = lastWaitMs === 0 || ranForMs > HEALTHY_RUN_MS;
  const waitMs = isFirstWait ? FIRST_WAIT_MS : Math.min(lastWaitMs * 2, LONGEST_WAIT_MS);
  return { waitMs, nextStartAtMs: atMs + waitMs + START_AGAIN_MS };
}

function restartsAfter(container: Container, exitCode: number): boolean {
  const { restartPolicy: policy, restarts } = container;
  switch (policy.kind) {
    case 'no':
      return false;
    case 'always':
    case 'unless-stopped':
      return true;
    case 'on-failure': {
      // Docker reads "on-failure:0" as no limit.
      const hasTriesLeft =
        policy.maxRetries === null || policy.maxRetries === 0 || restarts.count < policy.maxRetries;
      return exitCode !== 0 && hasTriesLeft;
    }
  }
}
