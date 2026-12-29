import { applyEvents } from '../state/apply-event';
import { assertMachineIsValid } from '../testing/assert-machine-is-valid';
import { LineSession } from '../testing/line-session';
import { createTestContainer, createTestImage, machineWith } from '../testing/machine-with';
import type { Machine } from '../types/machine';
import { planElapsedTime } from './plan-elapsed-time';

function containerNamed(machine: Machine, name: string) {
  const container = Object.values(machine.containers).find((candidate) => candidate.name === name);
  if (container === undefined) {
    throw new Error(`No container ${name}.`);
  }
  return container;
}

/** Plays the elapsed events at nowMs, as the store does, and checks the machine. */
function catchUp(session: LineSession, nowMs: number): void {
  session.machine = applyEvents(session.machine, planElapsedTime(session.machine, nowMs));
  assertMachineIsValid(session.machine);
  session.nowMs = nowMs;
}

describe('planElapsedTime', () => {
  it('ends "sleep 5" five seconds after it started, with its exit code', () => {
    const session = new LineSession();
    session.run('docker pull alpine');
    session.run('docker run -d --name nap alpine sleep 5');
    const nap = containerNamed(session.machine, 'nap');
    const startedAtMs = nap.startedAtMs ?? 0;

    expect(planElapsedTime(session.machine, startedAtMs + 4999)).toEqual([]);
    expect(planElapsedTime(session.machine, startedAtMs + 5000)).toEqual([
      { type: 'container.exited', containerId: nap.id, atMs: startedAtMs + 5000, exitCode: 0 },
    ]);

    catchUp(session, startedAtMs + 9000);
    const exited = containerNamed(session.machine, 'nap');
    expect(exited.status).toBe('exited');
    expect(exited.finishedAtMs).toBe(startedAtMs + 5000);
    expect(planElapsedTime(session.machine, startedAtMs + 9000)).toEqual([]);
  });

  it('removes a container started with --rm when it ends', () => {
    const session = new LineSession();
    session.run('docker pull alpine');
    session.run('docker run -d --rm --name nap alpine sleep 1');
    const nap = containerNamed(session.machine, 'nap');

    catchUp(session, session.nowMs + 2000);

    expect(session.machine.containers[nap.id]).toBeUndefined();
    expect(session.run('docker ps -a').lines).toEqual([
      'CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES',
    ]);
  });

  it('keeps the exit code of a server that gives up, as postgres does without a password', () => {
    const session = new LineSession();
    session.run('docker pull postgres:17-alpine');
    session.run('docker run -d --name pg postgres:17-alpine');
    const pg = containerNamed(session.machine, 'pg');
    expect(pg.status).toBe('running');

    catchUp(session, session.nowMs + 60_000);

    expect(containerNamed(session.machine, 'pg')).toMatchObject({
      status: 'exited',
      exitCode: 1,
    });
  });

  it('lists exits in the order they happen', () => {
    const image = createTestImage();
    const late = createTestContainer(image, {
      id: 'a'.repeat(64),
      name: 'late',
      status: 'running',
      startedAtMs: 0,
      plannedExit: { atMs: 300, exitCode: 2 },
    });
    const early = createTestContainer(image, {
      id: 'b'.repeat(64),
      name: 'early',
      status: 'running',
      startedAtMs: 0,
      plannedExit: { atMs: 100, exitCode: 0 },
    });
    const machine = machineWith({ images: [image], containers: [late, early] });

    const events = planElapsedTime(machine, 1000);

    expect(events.map((event) => event.type === 'container.exited' && event.atMs)).toEqual([
      100, 300,
    ]);
  });

  it('does not end a paused process until it runs again', () => {
    const image = createTestImage();
    const paused = createTestContainer(image, {
      status: 'paused',
      startedAtMs: 0,
      plannedExit: { atMs: 100, exitCode: 0 },
    });

    expect(planElapsedTime(machineWith({ images: [image], containers: [paused] }), 1000)).toEqual(
      [],
    );
  });

  it('closes a shell that is open inside the container first', () => {
    const image = createTestImage();
    const container = createTestContainer(image, {
      status: 'running',
      startedAtMs: 0,
      plannedExit: { atMs: 100, exitCode: 0 },
    });
    const machine = applyEvents(machineWith({ images: [image], containers: [container] }), [
      {
        type: 'session.opened',
        session: {
          kind: 'container',
          containerId: container.id,
          shell: 'sh',
          currentDirectory: '/',
          isMainProcess: false,
          pid: 7,
          command: 'sh',
          openedAtMs: 0,
          lastExitCode: 0,
          user: '',
          env: {},
          shellVariables: {},
          previousDirectory: null,
        },
      },
    ]);

    const events = planElapsedTime(machine, 100);
    const after = applyEvents(machine, events);

    expect(events.map((event) => event.type)).toEqual([
      'session.closed',
      'session.exit-code-set',
      'container.exited',
    ]);
    expect(after.sessions).toHaveLength(1);
    assertMachineIsValid(after);
  });
});
