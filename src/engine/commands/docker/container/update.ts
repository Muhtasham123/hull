import { parseMemorySize } from '../../../format/size';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { lookUpContainer } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container, ResourceLimits, RestartPolicy } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { HOST_CPUS, MINIMUM_MEMORY_BYTES, parseRestartPolicy } from './container-options';
import { noSuchContainer } from './each-container';

/*
 * "docker update": new memory and CPU limits or a new restart policy for containers
 * that exist, running or not. Texts from docs/real-output/11-container-tools.md and
 * 08-containers.md. Each container that worked prints its name; the errors come last,
 * after every name, as Docker collects them.
 */

export const updateCommand: CommandDefinition = {
  path: ['docker', 'container', 'update'],
  aliases: [['docker', 'update']],
  completes: 'containers',
  summary: 'Update configuration of one or more containers',
  usage: 'docker container update [OPTIONS] CONTAINER [CONTAINER...]',
  options: [
    { name: 'memory', shortName: 'm', kind: 'size', description: 'Memory limit' },
    {
      name: 'memory-swap',
      kind: 'text',
      description: 'Swap limit equal to memory plus swap: -1 to enable unlimited swap',
    },
    { name: 'cpus', kind: 'decimal', description: 'Number of CPUs' },
    {
      name: 'restart',
      kind: 'text',
      description: 'Restart policy to apply when a container exits',
    },
  ],
  minArguments: 1,
  maxArguments: null,
  plan: planUpdate,
};

interface UpdateRequest {
  memoryBytes: number | null;
  memorySwapBytes: number | null;
  cpus: number | null;
  restart: string | null;
}

type UpdateOutcome =
  | { kind: 'updated'; limits: ResourceLimits; restartPolicy: RestartPolicy }
  /** The daemon's message, without "Error response from daemon: " in front. */
  | { kind: 'failed'; message: string }
  | { kind: 'unsupported'; what: string };

const UNLIMITED_SWAP = -1;

function planUpdate(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const request = readRequest(parsed);
  if (request === null) {
    return new PlanBuilder(context.machine).fail(
      'you must provide one or more flags when using this command',
      1,
    );
  }
  if (request === 'unsupported') {
    return planUnsupported(
      context.machine,
      `docker update --memory-swap ${String(parsed.options['memory-swap'])}`,
    );
  }
  const builder = new PlanBuilder(context.machine);
  const errors: string[] = [];
  for (const typed of parsed.arguments) {
    const found = lookUpContainer(builder.machine, typed);
    if (found.kind === 'ambiguous') {
      return planUnsupported(
        context.machine,
        `a container ID prefix that fits more than one: ${typed}`,
      );
    }
    if (found.kind === 'missing') {
      errors.push(noSuchContainer(typed));
      continue;
    }
    const outcome = updateContainer(found.value, request);
    if (outcome.kind === 'unsupported') {
      return planUnsupported(context.machine, outcome.what);
    }
    if (outcome.kind === 'failed') {
      errors.push(`Error response from daemon: ${outcome.message}`);
      continue;
    }
    builder.addStep({
      title: `Update ${found.value.name}`,
      narration:
        'The daemon changes the limits of the running process through its cgroup, without a restart.',
      events: [
        {
          type: 'container.updated',
          containerId: found.value.id,
          limits: outcome.limits,
          restartPolicy: outcome.restartPolicy,
        },
      ],
      output: [createLine(typed)],
      durationMs: 100,
    });
  }
  if (errors.length === 0) {
    return builder.succeed();
  }
  builder.addStep({
    title: 'Error',
    output: errors.map((message) => createLine(message, 'error', 'stderr')),
  });
  return { ...builder.succeed(), exitCode: 1 };
}

/** The options given, null when there are none, or "unsupported" for a swap it cannot read. */
function readRequest(parsed: ParsedCommand): UpdateRequest | null | 'unsupported' {
  const memory = parsed.options['memory'];
  const swapText = parsed.options['memory-swap'];
  const cpus = parsed.options['cpus'];
  const restart = parsed.options['restart'];
  const memorySwapBytes = typeof swapText === 'string' ? readSwap(swapText) : null;
  if (memorySwapBytes === 'unsupported') {
    return 'unsupported';
  }
  const request: UpdateRequest = {
    memoryBytes: typeof memory === 'number' ? memory : null,
    memorySwapBytes,
    cpus: typeof cpus === 'number' ? cpus : null,
    restart: typeof restart === 'string' ? restart : null,
  };
  const isEmpty = Object.values(request).every((value) => value === null);
  return isEmpty ? null : request;
}

function readSwap(text: string): number | 'unsupported' {
  if (text === '-1') {
    return UNLIMITED_SWAP;
  }
  return parseMemorySize(text) ?? 'unsupported';
}

function updateContainer(container: Container, request: UpdateRequest): UpdateOutcome {
  if (!['created', 'running', 'exited'].includes(container.status)) {
    return {
      kind: 'unsupported',
      what: `docker update of a container that is ${container.status}`,
    };
  }
  const restartPolicy = readPolicy(container, request.restart);
  if (restartPolicy.kind !== 'policy') {
    return restartPolicy;
  }
  const memory = updateMemory(container, request);
  if (memory.kind !== 'memory') {
    return memory;
  }
  const cpus = updateCpus(container, request.cpus);
  if (typeof cpus !== 'number' && cpus !== null) {
    return cpus;
  }
  return {
    kind: 'updated',
    limits: { ...container.limits, ...memory.limits, cpus },
    restartPolicy: restartPolicy.policy,
  };
}

function readPolicy(
  container: Container,
  text: string | null,
): { kind: 'policy'; policy: RestartPolicy } | Exclude<UpdateOutcome, { kind: 'updated' }> {
  if (text === null) {
    return { kind: 'policy', policy: container.restartPolicy };
  }
  const read = parseRestartPolicy(text);
  if (read.kind !== 'policy') {
    return read.kind === 'daemon-error'
      ? { kind: 'failed', message: read.message }
      : { kind: 'unsupported', what: `docker update --restart ${text}` };
  }
  if (read.policy.kind !== 'no' && (container.isAutoRemoved || container.plannedExit !== null)) {
    // With --rm Docker refuses; a process that ends by itself would restart, not simulated yet.
    return { kind: 'unsupported', what: `docker update --restart ${text} on ${container.name}` };
  }
  return read;
}

/**
 * Docker compares a new memory limit with the swap limit that is already set: without
 * a new swap limit, the memory must fit under the old one, and a container with no
 * limits has a swap limit of 0, so it needs both.
 */
function updateMemory(
  container: Container,
  request: UpdateRequest,
):
  | { kind: 'memory'; limits: Pick<ResourceLimits, 'memoryBytes' | 'memorySwapBytes'> }
  | Exclude<UpdateOutcome, { kind: 'updated' }> {
  const { memoryBytes, memorySwapBytes } = request;
  const current = {
    memoryBytes: container.limits.memoryBytes,
    memorySwapBytes: container.limits.memorySwapBytes,
  };
  if (memoryBytes === null) {
    return memorySwapBytes === null
      ? { kind: 'memory', limits: current }
      : { kind: 'unsupported', what: 'docker update --memory-swap without --memory' };
  }
  if (memoryBytes < MINIMUM_MEMORY_BYTES) {
    return memoryBytes === 0
      ? { kind: 'unsupported', what: 'docker update --memory 0' }
      : { kind: 'failed', message: 'Minimum memory limit allowed is 6MB' };
  }
  if (memorySwapBytes !== null) {
    return memorySwapBytes === UNLIMITED_SWAP || memorySwapBytes >= memoryBytes
      ? { kind: 'memory', limits: { memoryBytes, memorySwapBytes } }
      : { kind: 'unsupported', what: 'docker update --memory-swap smaller than --memory' };
  }
  const swapNow = current.memorySwapBytes ?? (current.memoryBytes ?? 0) * 2;
  if (swapNow === UNLIMITED_SWAP) {
    return { kind: 'unsupported', what: 'docker update --memory with no swap limit' };
  }
  if (memoryBytes > swapNow) {
    return {
      kind: 'failed',
      message: `Cannot update container ${container.id}: Memory limit should be smaller than already set memoryswap limit, update the memoryswap at the same time`,
    };
  }
  return { kind: 'memory', limits: { memoryBytes, memorySwapBytes: swapNow } };
}

/** "--cpus 0" takes the limit away. The message names the 4 CPUs of the simulated host. */
function updateCpus(
  container: Container,
  cpus: number | null,
): number | null | Exclude<UpdateOutcome, { kind: 'updated' }> {
  if (cpus === null) {
    return container.limits.cpus;
  }
  if (cpus === 0) {
    return null;
  }
  if (cpus < 0) {
    return { kind: 'unsupported', what: `docker update --cpus ${String(cpus)}` };
  }
  if (cpus < 0.01 || cpus > HOST_CPUS) {
    const count = String(HOST_CPUS);
    return {
      kind: 'failed',
      message: `range of CPUs is from 0.01 to ${count}.00, as there are only ${count} CPUs available`,
    };
  }
  return cpus;
}
