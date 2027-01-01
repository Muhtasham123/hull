import { createMachine } from '@/engine';
import type { Container } from '@/engine';
import type { LabDefinition, LabProgress } from '../lab-types';
import { hasRun } from '../read-history';
import { findContainer, isFrom } from '../read-machine';

const LAB_ID = 'containers/detached';
const A_WHILE_MS = 10_000;
const WEB_IMAGE = 'nginx:alpine';

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Keep programs running in the background',
  createStartingMachine: (nowMs) => createMachine(LAB_ID, nowMs),
  tasks: [
    {
      id: 'background',
      instruction: `Run ${WEB_IMAGE} in a container named site, so that it keeps running and you get the prompt back.`,
      hints: [
        'Without an option, docker run keeps your shell busy for as long as the program runs.',
        'The option -d starts the container in the background. It goes before the image.',
        `Type docker run -d --name site ${WEB_IMAGE} and press Enter.`,
      ],
      isDone: (progress) => runsInBackground(progress, 'site'),
    },
    {
      id: 'second',
      instruction: `Run a second container from ${WEB_IMAGE} at the same time, named site2.`,
      hints: [
        'Your prompt is free, so you can type the same command again.',
        'Two containers cannot have the same name. Only the name changes.',
        `Type docker run -d --name site2 ${WEB_IMAGE} and press Enter.`,
      ],
      isDone: (progress) =>
        runsInBackground(progress, 'site') && runsInBackground(progress, 'site2'),
    },
    {
      id: 'keep-ubuntu',
      instruction: 'Make a container named helper from ubuntu that is still running after a while.',
      hints: [
        'By itself, the shell of ubuntu has nothing to do in the background and ends at once.',
        'Give it a main program that takes long. sleep only waits, for a number of seconds.',
        'Type docker run -d --name helper ubuntu sleep 600 and press Enter.',
      ],
      isDone: ({ machine }) => {
        const helper = findContainer(machine, 'helper');
        return helper !== undefined && isFrom(machine, helper, 'ubuntu:') && keepsRunning(helper);
      },
    },
  ],
  solution: [
    `docker run -d --name site ${WEB_IMAGE}`,
    `docker run -d --name site2 ${WEB_IMAGE}`,
    'docker run -d --name helper ubuntu sleep 600',
  ],
};

/** Running, and not because a docker run in the foreground is still waiting for it. */
function runsInBackground({ machine, history }: LabProgress, name: string): boolean {
  const container = findContainer(machine, name);
  if (container?.status !== 'running' || !isFrom(machine, container, WEB_IMAGE)) {
    return false;
  }
  return container.isDetached || history.some((record) => hasRun(record, isPlainStart));
}

/** A shell without input runs for a moment too, but its end is already planned. */
function keepsRunning({ status, startedAtMs, plannedExit }: Container): boolean {
  const endsAtMs = plannedExit?.atMs ?? Infinity;
  return status === 'running' && endsAtMs - (startedAtMs ?? 0) >= A_WHILE_MS;
}

/** "docker start" gives the prompt back too, unless -a attaches the shell to the container. */
function isPlainStart(words: readonly string[]): boolean {
  const isStart = /^docker( container)? (start|restart)( |$)/.test(words.join(' '));
  return isStart && !words.includes('-a') && !words.includes('--attach');
}
