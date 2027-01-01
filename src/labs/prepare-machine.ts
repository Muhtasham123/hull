import { applyEvents, createMachine, planLine } from '@/engine';
import type { Machine } from '@/engine';

/**
 * A computer on which somebody ran these lines before the lab, with the same time between
 * them. The last one ran that long before now.
 */
export function prepareMachine(
  seed: string,
  nowMs: number,
  earlier: { lines: readonly string[]; stepMs: number },
): Machine {
  const startMs = nowMs - earlier.lines.length * earlier.stepMs;
  return earlier.lines.reduce(
    (machine, line, index) => {
      const { steps } = planLine(line, machine, startMs + index * earlier.stepMs);
      return applyEvents(
        machine,
        steps.flatMap(({ events }) => events),
      );
    },
    createMachine(seed, startMs),
  );
}
