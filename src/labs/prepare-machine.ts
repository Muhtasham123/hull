import { applyEvents, createMachine, planElapsedTime, planLine } from '@/engine';
import type { Machine } from '@/engine';

/**
 * A computer on which somebody ran these lines before the lab, with the same time between
 * them. The last one ran that long before now. What ended or started again since then is done.
 */
export function prepareMachine(
  seed: string,
  nowMs: number,
  earlier: { lines: readonly string[]; stepMs: number },
): Machine {
  const startMs = nowMs - earlier.lines.length * earlier.stepMs;
  return earlier.lines.reduce(
    (machine, line, index) => {
      const atMs = startMs + index * earlier.stepMs;
      const { steps } = planLine(line, machine, atMs);
      const ran = applyEvents(
        machine,
        steps.flatMap(({ events }) => events),
      );
      return applyEvents(ran, planElapsedTime(ran, atMs + earlier.stepMs));
    },
    createMachine(seed, startMs),
  );
}
