import { planUnsupported } from '../commands/docker/errors';
import { planImageNotSimulated } from '../commands/docker/image/missing-image';
import { createLine, PlanBuilder } from '../plan/plan-builder';
import type { CommandContext, ParsedCommand } from '../types/command';
import type { MachineEvent } from '../types/events';
import type { CommandPlan } from '../types/plan';
import { BuildProblem } from './build-problem';
import { readBuildRequest } from './build-request';
import type { BuildRequest } from './build-request';
import { runBuild } from './build-run';
import { InteractiveScreen } from './interactive-screen';
import type { BuildScreen } from './interactive-screen';
import { PlainScreen } from './plain-screen';
import { fitDurations } from './step-times';
import type { BuildScript } from './vertex';

/*
 * "docker build": runs the whole build first, and then tells it step by step. The machine
 * gets what a step made when the next one starts, so after Ctrl+C the finished steps are in
 * the build cache and the unfinished one is not.
 */

export function planBuild(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { machine, nowMs } = context;
  const reading = readBuildRequest(parsed, machine);
  if (reading.kind === 'unsupported') {
    return planUnsupported(machine, reading.what);
  }
  if (reading.kind === 'wrong') {
    const screen = reading.isBeforeBuild ? 'quiet' : readScreen(parsed);
    const nothing = { vertices: [], graphStart: 0, skippedSteps: 0, warnings: [], excerpt: [] };
    const script = { ...nothing, error: reading.message, failedLine: null, imageId: null };
    return tellBuild(script, screen, context);
  }
  try {
    const outcome = runBuild(reading.request, machine, nowMs);
    if (outcome.kind === 'not-simulated') {
      return planImageNotSimulated(machine, outcome.reference);
    }
    const { script } = outcome;
    const prefix = 'ERROR: failed to build: failed to solve: ';
    const error = script.error === null ? null : `${prefix}${script.error}`;
    return tellBuild({ ...fitDurations(script), error }, reading.request.screen, context);
  } catch (problem) {
    if (problem instanceof BuildProblem) {
      return planUnsupported(machine, problem.message);
    }
    throw problem;
  }
}

function readScreen({ options }: ParsedCommand): BuildRequest['screen'] {
  if (options['quiet'] === true || options['progress'] === 'quiet') {
    return 'quiet';
  }
  return options['progress'] === 'plain' ? 'plain' : 'auto';
}

function tellBuild(
  script: BuildScript,
  kind: BuildRequest['screen'],
  context: CommandContext,
): CommandPlan {
  const builder = new PlanBuilder(context.machine);
  const screen = chooseScreen(script, kind, context);
  let waiting: BuildScript['vertices'][number]['results'] = [];
  script.vertices.forEach((vertex, index) => {
    const opening = index === 0 ? screen.begin() : [];
    const startedAtMs = builder.elapsedMs;
    builder.addStep({
      title: vertex.title,
      narration: vertex.narration,
      events: [...waiting, ...vertex.events],
      output: [...opening, ...screen.start(index, startedAtMs)],
      durationMs: vertex.durationMs,
      attachment: {
        kind: 'build',
        canceledOutput: [
          ...screen.cancel(index, startedAtMs + vertex.durationMs / 2),
          createLine(CANCELED_ERROR, 'error', 'stderr'),
        ],
      },
    });
    waiting = vertex.state === 'error' || vertex.state === 'canceled' ? [] : vertex.results;
  });
  const opening = script.vertices.length === 0 ? screen.begin() : [];
  const ending = [...opening, ...screen.end(builder.elapsedMs)];
  const failure = eventsOfFailure(script);
  const hasEnding = ending.length > 0 || waiting.length > 0 || failure.length > 0;
  if (hasEnding) {
    builder.addStep({
      title: script.error === null ? 'The image is ready' : 'The build stops',
      narration:
        script.error === null ? 'The image is on this computer now. Run it with docker run.' : null,
      events: [...waiting, ...failure],
      output: ending,
      durationMs: script.error === null ? END_MS : 0,
    });
  }
  if (script.error !== null) {
    return builder.fail(script.error, 1);
  }
  if (kind === 'quiet') {
    builder.addStep({ title: 'Print the ID', output: [createLine(script.imageId ?? '')] });
  }
  return builder.succeed();
}

/** Nothing to show when not even the Dockerfile was sent. */
function eventsOfFailure({ error, vertices, failedLine }: BuildScript): MachineEvent[] {
  return error === null || vertices.length === 0
    ? []
    : [{ type: 'trace.build-failed', line: failedLine }];
}

const CANCELED_ERROR = 'ERROR: failed to build: failed to solve: Canceled: context canceled';

/** Long enough to see the new image arrive. */
const END_MS = 300;

function chooseScreen(
  script: BuildScript,
  kind: BuildRequest['screen'],
  { isTerminal, terminalColumns }: CommandContext,
): BuildScreen {
  if (kind === 'quiet') {
    return new QuietScreen(script);
  }
  return kind === 'plain' || !isTerminal
    ? new PlainScreen(script)
    : new InteractiveScreen(script, terminalColumns);
}

/** "-q" prints nothing but the ID, or what went wrong. */
class QuietScreen implements BuildScreen {
  constructor(private readonly script: BuildScript) {}

  begin() {
    return [];
  }

  start() {
    return [];
  }

  cancel() {
    return [];
  }

  end() {
    return this.script.error === null
      ? []
      : this.script.excerpt.map((text) => createLine(text, 'normal', 'stderr'));
  }
}
