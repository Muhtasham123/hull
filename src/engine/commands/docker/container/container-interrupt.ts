import { endsWhenAsked, runsDefaultCommand } from '../../../behaviours/main-process';
import { findSetupStage, postgresInterruptedSetupLogs } from '../../../behaviours/postgres';
import type { PlanBuilder } from '../../../plan/plan-builder';
import type { Container, Image } from '../../../types/machine';
import type { ForegroundContainer, OutputLine } from '../../../types/plan';
import { exitEvents, logToOutput, requireContainer, shutDownServer } from './container-lifecycle';

/*
 * Ctrl+C on a container in the foreground, from docs/real-output/14-starting-and-stopping.md.
 * Without a terminal the docker client passes SIGINT on to process 1. With one, the
 * terminal sends it to every process that uses it. Linux drops the signal for a process 1
 * that did not ask for it, so "sleep" goes on running.
 */

/** A shell ended by SIGINT: 128 + 2. */
const INTERRUPTED_EXIT_CODE = 130;

export type InterruptResult =
  | { kind: 'stopped'; exitCode: number }
  /** The main process goes on, and so does the command that shows it. */
  | { kind: 'ignored' }
  | { kind: 'unsupported'; what: string };

type Answer =
  | { kind: 'shuts-down' }
  | { kind: 'ends'; exitCode: number }
  | { kind: 'gives-up-setup' }
  | { kind: 'ignores' }
  | { kind: 'unsupported'; what: string };

export function addInterruptSteps(
  builder: PlanBuilder,
  containerId: string,
  nowMs: number,
  waitingShell: ForegroundContainer['waitingShell'],
): InterruptResult {
  const container = requireContainer(builder.machine, containerId);
  const image = builder.machine.images[container.imageId];
  if (image === undefined || container.status !== 'running') {
    return { kind: 'unsupported', what: `Ctrl+C on ${container.imageReference} in the foreground` };
  }
  const answer = findAnswer(container, image, nowMs, waitingShell);
  if (answer.kind === 'unsupported') {
    return answer;
  }
  builder.addStep({
    title: 'Send SIGINT',
    narration: container.hasTty
      ? 'Ctrl+C sends SIGINT to every process that uses this terminal.'
      : "Ctrl+C sends SIGINT, and docker run passes it on to the container's main process.",
    events: [{ type: 'trace.process-signal', containerId, signal: 'SIGINT' }],
    durationMs: 300,
  });
  const atMs = nowMs + builder.elapsedMs;
  switch (answer.kind) {
    case 'ignores':
      return { kind: 'ignored' };
    case 'ends':
      addStoppedStep(builder, container, { atMs, exitCode: answer.exitCode });
      return { kind: 'stopped', exitCode: answer.exitCode };
    case 'gives-up-setup': {
      const lines = postgresInterruptedSetupLogs(image, atMs);
      builder.addStep({
        title: 'Give up the setup',
        narration: 'postgres was still making its database, so it removes the unfinished files.',
        events: [{ type: 'container.logged', containerId, lines }],
        output: lines.map(logToOutput),
      });
      addStoppedStep(builder, container, { atMs, exitCode: 1 });
      return { kind: 'stopped', exitCode: 1 };
    }
    case 'shuts-down':
      addShutdownSteps(builder, container, image, atMs);
      return { kind: 'stopped', exitCode: 0 };
  }
}

function findAnswer(
  container: Container,
  image: Image,
  nowMs: number,
  waitingShell: ForegroundContainer['waitingShell'],
): Answer {
  if (!runsDefaultCommand(container, image)) {
    const shellEnds = waitingShell === 'sh' || (waitingShell === 'bash' && container.hasTty);
    return shellEnds ? { kind: 'ends', exitCode: INTERRUPTED_EXIT_CODE } : { kind: 'ignores' };
  }
  if (endsWhenAsked(container, image, nowMs)) {
    return { kind: 'shuts-down' };
  }
  // What is left is a postgres that is not ready: only a terminal reaches its setup programs.
  if (image.behaviourId !== 'database' || !container.hasTty) {
    return { kind: 'ignores' };
  }
  return findSetupStage(container, nowMs) === 'making-files'
    ? { kind: 'gives-up-setup' }
    : { kind: 'unsupported', what: 'Ctrl+C while postgres creates its first database' };
}

function addShutdownSteps(
  builder: PlanBuilder,
  container: Container,
  image: Image,
  atMs: number,
): void {
  const shutdown = shutDownServer(
    container,
    image,
    { name: 'SIGINT', target: container.hasTty ? 'every-process' : 'main-process' },
    atMs,
  );
  builder.addStep({
    title: 'Shut down',
    narration: 'The server finishes its work, and logs what it does.',
    events: shutdown.events,
    output: shutdown.logs.map(logToOutput),
    durationMs: shutdown.endedAtMs - atMs,
  });
  addStoppedStep(builder, container, { atMs: shutdown.endedAtMs, exitCode: 0 });
}

function addStoppedStep(
  builder: PlanBuilder,
  container: Container,
  exit: { atMs: number; exitCode: number },
): void {
  builder.addStep({
    title: 'The container stops',
    narration: container.isAutoRemoved
      ? 'The main process ended, so the container stopped, and --rm removed it.'
      : 'The main process ended, so the container stopped. It stays until it is removed.',
    events: exitEvents(container, exit.atMs, exit.exitCode),
    durationMs: 300,
  });
}

/** What docker run prints when Ctrl+C was ignored three times and it stops waiting. */
export function forcedExitOutput(): OutputLine[] {
  return ['', 'got 3 SIGTERM/SIGINTs, forcefully exiting'].map((text) => ({
    stream: 'stderr',
    text,
    tone: 'normal',
    replaceKey: null,
    hasNewline: true,
  }));
}
