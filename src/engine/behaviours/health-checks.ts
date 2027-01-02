import { findImageOf } from '../state/selectors';
import { describeExecFailure, IDS_USED_BY_EXEC } from '../commands/docker/container/exec-failure';
import { planAsNewProcess } from '../commands/in-container/programs';
import type { ProgramPlan } from '../commands/in-container/programs';
import { goDuration } from '../format/go-time';
import { healthcheckRulesOf, isInStartPeriod, nextCheckAtMs } from '../state/health-events';
import type { HealthcheckRules } from '../state/health-events';
import type { MachineEvent } from '../types/events';
import type { Container, HealthProbe, HealthStatus, Machine } from '../types/machine';

/*
 * HEALTHCHECK: Docker runs a command inside the container again and again, as "docker exec"
 * does, and its exit code says how the container is. Recorded in
 * docs/real-output/26-built-images.md.
 */

const DEFAULT_SHELL = ['/bin/sh', '-c'];
/** Starting and ending the command of a check takes about this long. */
const PROBE_MS = 100;
const COULD_NOT_RUN_EXIT_CODE = -1;
const TERMINAL_COLUMNS = 80;

interface Probing {
  /** Null when the simulator cannot do what the check does. */
  probe: HealthProbe | null;
  events: MachineEvent[];
}

/** What the simulator cannot check, for the message of "docker run", or null. */
export function findUnsupportedCheck(
  machine: Machine,
  container: Container,
  nowMs: number,
): string | null {
  const rules = healthcheckRulesOf(container);
  if (rules === null) {
    return null;
  }
  const result = runCheck(machine, container, nowMs);
  return result.kind === 'unsupported' ? `the health check "${checkText(container)}"` : null;
}

function checkText(container: Container): string {
  return container.healthcheck?.test.slice(1).join(' ') ?? '';
}

/** One check that is due at atMs, with what it changes. */
export function planHealthCheck(
  machine: Machine,
  containerId: string,
  atMs: number,
): MachineEvent[] {
  const container = machine.containers[containerId];
  const rules = container === undefined ? null : healthcheckRulesOf(container);
  if (container === undefined || rules === null) {
    return [];
  }
  const { probe, events } = probeContainer(machine, container, rules, atMs);
  const { failingStreak } = container.healthChecks;
  if (probe === null) {
    // It worked at the start, so the student changed something. There is no honest result.
    return [
      { type: 'container.health-checked', containerId, probe, failingStreak, nextAtMs: null },
    ];
  }
  const { health, streak } = judge(container, probe, rules);
  const checked = { ...container, health };
  return [
    ...events,
    {
      type: 'container.health-checked',
      containerId,
      probe,
      failingStreak: streak,
      nextAtMs: nextCheckAtMs(checked, probe.endMs),
    },
    ...(health === container.health
      ? []
      : [{ type: 'container.health-changed' as const, containerId, health }]),
  ];
}

function judge(
  container: Container,
  probe: HealthProbe,
  rules: HealthcheckRules,
): { health: HealthStatus; streak: number } {
  if (probe.exitCode === 0) {
    return { health: 'healthy', streak: 0 };
  }
  const { failingStreak } = container.healthChecks;
  if (isInStartPeriod(container, probe.startMs)) {
    return { health: container.health, streak: failingStreak };
  }
  const streak = failingStreak + 1;
  return { health: streak >= rules.retries ? 'unhealthy' : container.health, streak };
}

function probeContainer(
  machine: Machine,
  container: Container,
  rules: HealthcheckRules,
  atMs: number,
): Probing {
  const result = runCheck(machine, container, atMs);
  const failed = (output: string, lastsMs: number): Probing => ({
    events: [],
    probe: {
      startMs: atMs,
      endMs: atMs + lastsMs,
      exitCode: COULD_NOT_RUN_EXIT_CODE,
      output,
    },
  });
  if (result.kind === 'unsupported') {
    return { probe: null, events: [] };
  }
  if (result.kind !== 'ran') {
    return failed(describeExecFailure(result), PROBE_MS);
  }
  if (result.runsForMs === null || result.runsForMs > rules.timeoutMs) {
    const limit = goDuration(rules.timeoutMs);
    return failed(`Health check exceeded timeout (${limit})`, rules.timeoutMs);
  }
  const lines = result.plan.steps.flatMap((step) => step.output);
  return {
    events: result.plan.steps.flatMap((step) => step.events),
    probe: {
      startMs: atMs,
      endMs: atMs + Math.max(PROBE_MS, result.runsForMs),
      exitCode: result.plan.exitCode,
      output: lines.map(({ text, hasNewline }) => text + (hasNewline ? '\n' : '')).join(''),
    },
  };
}

function runCheck(machine: Machine, container: Container, nowMs: number): ProgramPlan {
  const [form, ...words] = container.healthcheck?.test ?? [];
  const shell = findImageOf(machine, container)?.built?.shell ?? [];
  const command =
    form === 'CMD-SHELL' ? [...(shell.length === 0 ? DEFAULT_SHELL : shell), ...words] : words;
  return planAsNewProcess(
    command,
    {
      machine,
      container,
      nowMs,
      isTerminal: false,
      terminalColumns: TERMINAL_COLUMNS,
      user: container.user,
      workingDir: container.workingDir === '' ? '/' : container.workingDir,
      extraEnv: {},
      stdin: '',
    },
    { parentPid: 0, terminal: '?', idsUsedAfterwards: IDS_USED_BY_EXEC, isRemembered: false },
  );
}
