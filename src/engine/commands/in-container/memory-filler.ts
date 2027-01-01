import { catalogueNameOf } from '../../catalogue/catalogue';
import { PlanBuilder } from '../../plan/plan-builder';
import type { ProgramContext, ProgramPlan } from './programs';

/*
 * "tail /dev/zero" looks for the last lines of a file that never ends and has no lines, so
 * it keeps everything in memory. It is the usual way to show what --memory does. Recorded in
 * docs/real-output/22-memory-settings-and-paths.md.
 */

/** Real computers need from one second to twenty for it. */
const FILL_MS = 2000;
/** 128 + 9, the number of SIGKILL. */
const KILLED_EXIT_CODE = 137;
/** Its "tail" comes from another project, and used less than 2 MB after five minutes. */
const IMAGE_WITH_FRUGAL_TAIL = 'ubuntu:latest';
const UNLIMITED = -1;

export function planMemoryFiller(context: ProgramContext): ProgramPlan {
  const { container, machine, shell } = context;
  const { memoryBytes, memorySwapBytes } = container.limits;
  if (memoryBytes === null || memoryBytes === 0 || memorySwapBytes === UNLIMITED) {
    return { kind: 'unsupported', what: 'tail /dev/zero in a container without a memory limit' };
  }
  if (catalogueNameOf(container) === IMAGE_WITH_FRUGAL_TAIL) {
    return { kind: 'unsupported', what: `tail /dev/zero in ${IMAGE_WITH_FRUGAL_TAIL}` };
  }
  if (shell?.runsLine === false) {
    return { kind: 'unsupported', what: 'tail /dev/zero in a typed shell' };
  }
  const builder = new PlanBuilder(machine);
  builder.addStep({ title: 'Fill the memory', durationMs: FILL_MS });
  builder.addStep({
    title: 'The memory is full',
    narration:
      'The program wants more memory than the container may use, so the kernel ends it at once.',
    events: [{ type: 'container.memory-exhausted', containerId: container.id }],
  });
  return {
    kind: 'ran',
    plan: { ...builder.succeed(), exitCode: KILLED_EXIT_CODE },
    runsForMs: FILL_MS,
  };
}
