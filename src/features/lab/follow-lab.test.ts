import { createMachine } from '@/engine';
import type { LabDefinition } from '@/labs/lab-types';
import { useProgressStore } from '@/stores/progress-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { followLab } from './follow-lab';

const LESSON = 'test/lesson';
const NOW_MS = Date.UTC(2027, 0, 1);

const lab: LabDefinition = {
  id: LESSON,
  title: 'Test lab',
  createStartingMachine: (nowMs) => createMachine('test', nowMs),
  tasks: [
    {
      id: 'running',
      instruction: 'Have a running container.',
      hints: ['One', 'Two'],
      isDone: ({ machine }) =>
        Object.values(machine.containers).some(({ status }) => status === 'running'),
    },
    {
      id: 'looked',
      instruction: 'List the images.',
      hints: ['One', 'Two'],
      isDone: ({ history }) =>
        history.some(({ line, exitCode }) => line === 'docker images' && exitCode === 0),
    },
  ],
  solution: ['docker run -d alpine sleep 60', 'docker images'],
};

let stop: () => void;

function store() {
  return useWorkspaceStore.getState();
}

function doneTaskIds(): readonly string[] {
  return useProgressStore.getState().lessons[LESSON]?.doneTaskIds ?? [];
}

beforeEach(() => {
  localStorage.clear();
  useProgressStore.setState({ lessons: {} });
  const startingMachine = lab.createStartingMachine(NOW_MS);
  store().openMachine(startingMachine);
  stop = followLab({ lab, lessonId: LESSON, startingMachine });
});

afterEach(() => {
  stop();
});

describe('following a lab', () => {
  it('ticks nothing for a command that does not reach the goal', () => {
    store().submitLine('docker run -d missing-image');
    store().applyAllSteps();
    expect(doneTaskIds()).toEqual([]);
  });

  it('ticks a task that a later step of the same command undoes', () => {
    store().submitLine('docker run hello-world');
    store().applyAllSteps();
    expect(Object.values(store().machine.containers)[0]?.status).toBe('exited');
    expect(doneTaskIds()).toEqual(['running']);
  });

  it('keeps a finished task when the machine leaves the goal', () => {
    store().submitLine('docker run -d --name box alpine sleep 60');
    store().applyAllSteps();
    store().submitLine('docker rm -f box');
    store().applyAllSteps();
    expect(doneTaskIds()).toEqual(['running']);
  });

  it('sees a line that leaves no trace, once it has ended', () => {
    store().submitLine('docker images');
    expect(doneTaskIds()).toEqual([]);
    store().applyAllSteps();
    expect(doneTaskIds()).toEqual(['looked']);
  });

  it('completes the lesson with the last task, and stops when asked to', () => {
    store().submitLine('docker images');
    store().applyAllSteps();
    expect(useProgressStore.getState().lessons[LESSON]?.completedAtMs).toBeNull();
    stop();
    store().submitLine('docker run hello-world');
    store().applyAllSteps();
    expect(doneTaskIds()).toEqual(['looked']);
  });
});
