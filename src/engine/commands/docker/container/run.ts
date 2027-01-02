import { mainWordsOf } from '../../../behaviours/main-words';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { lookUpImage } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container, Image } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { isWrittenOutImageId, readImageReference, shortName } from '../image-reference';
import { planImageNotSimulated } from '../image/missing-image';
import { addPullSteps } from '../image/pull-steps';
import {
  addCreateStep,
  buildContainer,
  nameConflictMessage,
  requireContainer,
} from './container-lifecycle';
import { addStartSteps, foregroundOf } from './container-start';
import type { ContainerRequest } from './container-options';
import { isInteractiveShell } from '../../in-container/programs';
import { CONTAINER_OPTIONS, readContainerRequest, RUN_OPTIONS } from './container-options';

/*
 * "docker run" and "docker create". Texts from docs/real-output/01-images-containers-
 * volumes-networks.md, 06-help-and-flags.md and 08-containers.md.
 */

export const runCommand: CommandDefinition = {
  path: ['docker', 'container', 'run'],
  completes: 'images',
  aliases: [['docker', 'run']],
  summary: 'Create and run a new container from an image',
  usage: 'docker container run [OPTIONS] IMAGE [COMMAND] [ARG...]',
  options: RUN_OPTIONS,
  minArguments: 1,
  maxArguments: null,
  stopsAtFirstArgument: true,
  plan: (parsed, context) => planRunOrCreate(parsed, context, 'run'),
};

export const createCommand: CommandDefinition = {
  path: ['docker', 'container', 'create'],
  completes: 'images',
  aliases: [['docker', 'create']],
  summary: 'Create a new container',
  usage: 'docker container create [OPTIONS] IMAGE [COMMAND] [ARG...]',
  options: CONTAINER_OPTIONS,
  minArguments: 1,
  maxArguments: null,
  stopsAtFirstArgument: true,
  plan: (parsed, context) => planRunOrCreate(parsed, context, 'create'),
};

type Mode = 'run' | 'create';

/**
 * "docker run" wraps its errors as "docker: ..." with a pointer to its help and exit
 * code 125. "docker create" prints the daemon's message as it is, with exit code 1.
 */
class RunErrors {
  constructor(
    private readonly builder: PlanBuilder,
    private readonly mode: Mode,
    private readonly commandPath: string,
  ) {}

  client(message: string, exitCode = 125, hint?: string): CommandPlan {
    if (this.mode === 'create') {
      return this.builder.fail(message, 1, hint);
    }
    return this.builder.fail(
      `docker: ${message}\n\nRun '${this.commandPath} --help' for more information`,
      exitCode,
      hint,
    );
  }

  daemon(message: string, exitCode = 125, hint?: string): CommandPlan {
    return this.client(`Error response from daemon: ${message}`, exitCode, hint);
  }
}

function planRunOrCreate(parsed: ParsedCommand, context: CommandContext, mode: Mode): CommandPlan {
  const builder = new PlanBuilder(context.machine);
  const errors = new RunErrors(builder, mode, context.commandPath);
  const reading = readContainerRequest(parsed, context.machine);
  switch (reading.kind) {
    case 'client-error':
      return errors.client(reading.message);
    case 'daemon-error':
      return errors.daemon(reading.message);
    case 'unsupported':
      return planUnsupported(context.machine, reading.what);
    case 'request':
      break;
  }
  const { request } = reading;
  const unsupported = findUnsupportedCombination(request, mode);
  if (unsupported !== null) {
    return planUnsupported(context.machine, unsupported);
  }
  builder.addStep({
    title: 'Ask the daemon',
    narration: 'The docker command only sends a request. The Docker daemon does the work.',
    events: [{ type: 'trace.api-request', method: 'POST', path: '/containers/create' }],
    durationMs: 150,
  });
  const image = findOrPullImage(builder, request, context, errors);
  if (!('id' in image)) {
    return image;
  }
  const built = buildContainer(request, image, builder.machine, context.nowMs + builder.elapsedMs);
  if (built.kind === 'name-taken') {
    return errors.daemon(nameConflictMessage(request.name ?? '', built.holder));
  }
  if (built.kind === 'bad-name') {
    return errors.daemon(built.message);
  }
  if (built.kind === 'no-command') {
    return errors.daemon('no command specified');
  }
  const { container } = built;
  if (readsOpenInput(container, request)) {
    return planUnsupported(context.machine, `${mode} -i with ${container.command.join(' ')}`);
  }
  return createThenStart(builder, container, { request, context, errors, mode });
}

function createThenStart(
  builder: PlanBuilder,
  container: Container,
  run: { request: ContainerRequest; context: CommandContext; errors: RunErrors; mode: Mode },
): CommandPlan {
  addCreateStep(builder, container);
  if (run.mode === 'create' || run.request.isDetached) {
    builder.addStep({ title: 'Print the ID', output: [createLine(container.id)] });
  }
  if (run.mode === 'create') {
    return builder.succeed();
  }
  return planStart(builder, container.id, run.request, run.context, run.errors);
}

/**
 * Input from the keyboard without a terminal, and a terminal without input, were not
 * recorded. In the background, -i only keeps a shell's input open, so the shell waits.
 */
function findUnsupportedCombination(request: ContainerRequest, mode: Mode): string | null {
  const isInBackground = mode === 'create' || request.isDetached;
  if (request.hasTty && !request.isInteractive) {
    return `${mode} with -t but without -i`;
  }
  if (request.isInteractive && !request.hasTty && !isInBackground) {
    return `${mode} with -i but without -t`;
  }
  return null;
}

/** A program other than a shell would read the open input, which is not simulated. */
function readsOpenInput(container: Container, request: ContainerRequest): boolean {
  const isInBackground = request.isDetached || !request.hasTty;
  return request.isInteractive && isInBackground && !isInteractiveShell(mainWordsOf(container));
}

/** The image, after a pull when needed, or the plan that ends the command. */
function findOrPullImage(
  builder: PlanBuilder,
  request: ContainerRequest,
  context: CommandContext,
  errors: RunErrors,
): Image | CommandPlan {
  const reading = readImageReference(request.imageText);
  if (reading.kind === 'invalid') {
    return errors.client(reading.message);
  }
  if (reading.kind !== 'name') {
    return planUnsupported(context.machine, `${context.commandPath} ${request.imageText}`);
  }
  const { reference } = reading;
  const found = lookUpImage(builder.machine, request.imageText);
  if (found.kind === 'found' && request.pull !== 'always') {
    return found.value;
  }
  if (isWrittenOutImageId(request.imageText)) {
    return planUnknownId(request, context, errors);
  }
  if (request.pull === 'never') {
    return errors.daemon(`No such image: ${shortName(reference)}`);
  }
  if (request.pull === 'missing') {
    // Docker writes this and the pull to stderr, so stdout keeps only the ID.
    builder.addStep({
      title: 'Look for the image',
      narration: 'The image is not on this computer, so Docker downloads it first.',
      output: [
        createLine(`Unable to find image '${shortName(reference)}' locally`, 'normal', 'stderr'),
      ],
      durationMs: 200,
    });
  }
  const pulled = addPullSteps(builder, reference, 'stderr');
  switch (pulled.kind) {
    case 'unsupported':
      return planUnsupported(context.machine, pulled.what);
    case 'not-simulated':
      return planImageNotSimulated(context.machine, reference);
    case 'failed':
      return errors.daemon(pulled.daemonMessage);
    case 'pulled':
      return pulled.image;
  }
}

/** Docker does not look for an ID on a registry (docs/real-output/30-again-files-and-help.md). */
function planUnknownId(
  { imageText, pull }: ContainerRequest,
  context: CommandContext,
  errors: RunErrors,
): CommandPlan {
  return pull === 'missing'
    ? errors.daemon(`No such image: ${imageText}`)
    : planUnsupported(context.machine, `${context.commandPath} --pull ${pull} with an image ID`);
}

function planStart(
  builder: PlanBuilder,
  containerId: string,
  request: ContainerRequest,
  context: CommandContext,
  errors: RunErrors,
): CommandPlan {
  const isAttached = !request.isDetached;
  const result = addStartSteps(builder, containerId, {
    nowMs: context.nowMs,
    isAttached,
    terminalColumns: context.terminalColumns,
  });
  if (result.kind === 'unsupported') {
    return planUnsupported(context.machine, result.what);
  }
  if (result.kind === 'failed') {
    removeIfAutoRemoved(builder, containerId);
    return errors.daemon(result.daemonMessage, result.exitCode, result.hint);
  }
  if (!isAttached) {
    return builder.succeed();
  }
  if (result.hasEnded) {
    const plan = builder.succeed();
    return { ...plan, exitCode: result.exitCode };
  }
  const container = requireContainer(builder.machine, containerId);
  const words = mainWordsOf(container);
  if (request.hasTty && isInteractiveShell(words)) {
    return openShell(builder, containerId, words);
  }
  return builder.succeed(result.attachment ?? foregroundOf(containerId, null));
}

/** "docker run -it alpine sh": the student's terminal now talks to the shell inside. */
function openShell(
  builder: PlanBuilder,
  containerId: string,
  words: readonly string[],
): CommandPlan {
  const container = requireContainer(builder.machine, containerId);
  const program = container.command.at(-1)?.split('/').pop();
  builder.addStep({
    title: 'Attach the terminal',
    narration: 'Your keyboard and screen are now connected to the shell inside the container.',
    events: [
      {
        type: 'session.opened',
        session: {
          kind: 'container',
          containerId,
          shell: program === 'bash' ? 'bash' : 'sh',
          currentDirectory: container.workingDir === '' ? '/' : container.workingDir,
          isMainProcess: true,
          pid: 1,
          command: words.join(' '),
          openedAtMs: container.startedAtMs ?? 0,
          lastExitCode: 0,
          user: container.user,
          env: {},
          shellVariables: {},
          previousDirectory: null,
        },
      },
    ],
  });
  return builder.succeed();
}

function removeIfAutoRemoved(builder: PlanBuilder, containerId: string): void {
  const container = builder.machine.containers[containerId];
  if (container?.isAutoRemoved === true) {
    builder.addStep({
      title: 'Remove',
      narration: '--rm removes the container as soon as it has ended.',
      events: [{ type: 'container.removed', containerId }],
    });
  }
}
