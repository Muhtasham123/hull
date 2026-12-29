import { createId } from '../format/id';
import type { Container } from '../types/machine';

/*
 * Process IDs on the simulated host. Real ones depend on what else the computer runs,
 * so the simulator makes them up from the container, and gives the same answer every
 * time it is asked, until the container starts again.
 */

/**
 * Docker's own work to start a container uses process IDs 2 to 6 inside it, so the first
 * program after the main process is 7 (docs/real-output/15-processes-and-addresses.md).
 */
export const LAST_PID_OF_START = 6;

const LOWEST_PID = 1000;
const PID_COUNT = 30_000;
const HEX_DIGITS = 8;
const HEX = 16;

/** The host's PID of the container's main process, or 0 when it does not run. */
export function mainProcessPid(container: Container): number {
  const isUp = container.status === 'running' || container.status === 'paused';
  if (!isUp || container.startedAtMs === null) {
    return 0;
  }
  const hash = createId(container.id, container.startedAtMs, 'pid').slice(0, HEX_DIGITS);
  return LOWEST_PID + (Number.parseInt(hash, HEX) % PID_COUNT);
}
