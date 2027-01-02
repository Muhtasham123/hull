import { findImageOf } from '../../../state/selectors';
import { endsWhenAsked, runsDefaultCommand, stopSignalOf } from '../../../behaviours/main-process';
import { findSetupStage, postgresInterruptedSetupLogs } from '../../../behaviours/postgres';
import { needEngineData } from '../../../data/engine-data';
import type { PlanBuilder } from '../../../plan/plan-builder';
import type { Container, Image, LogLine } from '../../../types/machine';
import type { ForegroundContainer, OutputLine } from '../../../types/plan';
import {
  describeEnd,
  exitEvents,
  logToOutput,
  ownEndEvents,
  requireContainer,
  shutDownServer,
} from './container-lifecycle';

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
  | { kind: 'ends'; exitCode: number; logs: readonly LogLine[] }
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
  const image = findImageOf(builder.machine, container);
  if (image === undefined || container.status !== 'running') {
    return { kind: 'unsupported', what: `Ctrl+C on ${container.imageReference} in the foreground` };
  }
  const answer = findAnswer(container, image, nowMs, waitingShell);
  if (answer.kind === 'unsupported') {
    return answer;
  }
  if (answer.kind === 'ignores' && isStoppedByHand(container, image) && hasPolicy(container)) {
    // Docker would no longer restart it when it ends later, which was not recorded.
    return { kind: 'unsupported', what: 'Ctrl+C on a program that ignores it, with --restart' };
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
      addLastWords(builder, containerId, answer.logs);
      addStoppedStep(builder, container, image, { atMs, exitCode: answer.exitCode });
      return { kind: 'stopped', exitCode: answer.exitCode };
    case 'gives-up-setup': {
      const lines = postgresInterruptedSetupLogs(image, atMs);
      builder.addStep({
        title: 'Give up the setup',
        narration: 'postgres was still making its database, so it removes the unfinished files.',
        events: [{ type: 'container.logged', containerId, lines }],
        output: lines.map(logToOutput),
      });
      addStoppedStep(builder, container, image, { atMs, exitCode: 1 });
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
  if (container.server !== null) {
    return findServerAnswer(container, nowMs);
  }
  if (!runsDefaultCommand(container, image)) {
    const shellEnds = waitingShell === 'sh' || (waitingShell === 'bash' && container.hasTty);
    return shellEnds
      ? { kind: 'ends', exitCode: INTERRUPTED_EXIT_CODE, logs: [] }
      : { kind: 'ignores' };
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

function addLastWords(builder: PlanBuilder, containerId: string, logs: readonly LogLine[]): void {
  if (logs.length === 0) {
    return;
  }
  builder.addStep({
    title: 'The program ends',
    narration: 'The program notices the signal, writes an error and ends.',
    events: [{ type: 'container.logged', containerId, lines: [...logs] }],
    output: logs.map(logToOutput),
  });
}

/** A web server of the student. */
function findServerAnswer(container: Container, nowMs: number): Answer {
  const target = container.hasTty ? 'every-process' : 'main-process';
  const end = needEngineData('app-programs').end(container, { name: 'SIGINT', target }, nowMs);
  switch (end) {
    case 'ignores':
      return { kind: 'ignores' };
    case 'unsupported':
      return { kind: 'unsupported', what: 'Ctrl+C on this web server' };
    default:
      return { kind: 'ends', ...end };
  }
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
  addStoppedStep(builder, container, image, { atMs: shutdown.endedAtMs, exitCode: 0 });
}

/**
 * Without a terminal the signal goes through the daemon, which takes the container as
 * stopped by hand, unless the image asks to be stopped with another signal, as nginx does.
 * With a terminal the daemon never sees the signal, so the restart policy applies.
 */
function isStoppedByHand(container: Container, image: Image): boolean {
  return !container.hasTty && stopSignalOf(image) !== 'SIGQUIT';
}

function hasPolicy(container: Container): boolean {
  return container.restartPolicy.kind !== 'no';
}

function addStoppedStep(
  builder: PlanBuilder,
  container: Container,
  image: Image,
  exit: { atMs: number; exitCode: number },
): void {
  const events = isStoppedByHand(container, image)
    ? exitEvents(container, exit.atMs, exit.exitCode)
    : ownEndEvents(container, exit.atMs, exit.exitCode);
  builder.addStep({
    title: 'The container stops',
    narration: describeEnd(container, events),
    events,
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
