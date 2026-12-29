import { findRecordedBlock } from '../../../../../tests/real-output';
import { LineSession } from '../../../testing/line-session';

/*
 * Restart policies when the main process ends by itself, against
 * docs/real-output/14-starting-and-stopping.md.
 */

const RECORDING = '14-starting-and-stopping.md';
const STATE = "docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}'";

function startSession(...images: string[]): LineSession {
  const session = new LineSession();
  for (const image of images.length > 0 ? images : ['alpine']) {
    session.run(`docker pull ${image}`);
  }
  return session;
}

function containerNamed(session: LineSession, name: string) {
  const container = Object.values(session.machine.containers).find(
    (candidate) => candidate.name === name,
  );
  if (container === undefined) {
    throw new Error(`No container ${name}.`);
  }
  return container;
}

/** The container waits for its next start. */
function crashing(): LineSession {
  const session = startSession();
  session.run("docker run -d --name crash --restart always alpine sh -c 'echo start; exit 1'");
  session.wait(5000);
  while (containerNamed(session, 'crash').status !== 'restarting') {
    session.wait(100);
  }
  return session;
}

/** What the recording printed, with the simulated container's ID in it. */
function recorded(session: LineSession, command: string) {
  const block = findRecordedBlock(RECORDING, command);
  const { id } = containerNamed(session, 'crash');
  return {
    lines: block.lines
      .filter((line) => line !== '(no output)')
      .map((line) =>
        line.replace(/[0-9a-f]{64}/, id).replace(/^[0-9a-f]{12} /, `${id.slice(0, 12)} `),
      ),
    exitCode: block.exitCode,
  };
}

describe('restart policies', () => {
  it('waits 100 ms after the first end, twice as long each time, and at most a minute', () => {
    const session = startSession();
    session.run('docker run -d --name crash --restart always alpine false');
    const waits: number[] = [];
    let seen = 0;
    while (waits.length < 12) {
      const { restarts } = containerNamed(session, 'crash');
      if (restarts.count > seen) {
        seen = restarts.count;
        waits.push(restarts.waitMs);
      }
      session.wait(200);
    }

    expect(waits).toEqual([
      100, 200, 400, 800, 1600, 3200, 6400, 12_800, 25_600, 51_200, 60_000, 60_000,
    ]);
  });

  it('starts the waits over after a run of more than 10 seconds', () => {
    const session = startSession();
    session.run('docker run -d --name slow --restart always alpine sleep 11');
    const waits = new Set<number>();
    for (let second = 0; second < 40; second += 1) {
      session.wait(1000);
      waits.add(containerNamed(session, 'slow').restarts.waitMs);
    }

    expect([...waits]).toEqual([0, 100]);
    expect(containerNamed(session, 'slow').restarts.count).toBe(3);
  });

  it.each([
    ['of3', "--restart on-failure:3 alpine sh -c 'echo try; exit 1'"],
    ['of0', '--restart on-failure:3 alpine true'],
    ['no', 'alpine false'],
  ])('leaves %s stopped as recorded', (name, rest) => {
    const session = startSession();
    session.run(`docker run -d --name ${name} ${rest}`);
    session.wait(20_000);

    expect(session.run(`${STATE} ${name}`).lines).toEqual(
      findRecordedBlock(RECORDING, `${STATE} ${name}`).lines,
    );
    if (name === 'of3') {
      expect(session.run('docker logs of3').lines).toEqual(
        findRecordedBlock(RECORDING, 'docker logs of3').lines,
      );
    }
  });

  it('starts a container that ended well again with always and unless-stopped', () => {
    const session = startSession('hello-world');
    session.run('docker run -d --name one --restart always hello-world');
    session.run('docker run -d --name two --restart unless-stopped hello-world');
    session.wait(1000);

    expect(containerNamed(session, 'one').restarts.count).toBeGreaterThan(1);
    expect(containerNamed(session, 'two').restarts.count).toBeGreaterThan(1);
  });

  it('shows the last run in the foreground, and goes on in the background', () => {
    const session = startSession();
    const line = "docker run --name r1 --restart on-failure:2 alpine sh -c 'echo try; exit 4'";
    const run = session.run(line);
    expect({ lines: run.lines, exitCode: run.exitCode }).toMatchObject({
      lines: ['try'],
      exitCode: 4,
    });

    session.wait(5000);
    expect(session.run(`${STATE} r1`).lines).toEqual(['exited 4 2']);
    expect(session.run('docker logs r1').lines).toEqual(['try', 'try', 'try']);
  });

  it('restarts a container whose shell the student left', () => {
    const session = startSession();
    session.run('docker run -it --name r4 --restart always alpine');
    expect(session.run('exit 3').exitCode).toBe(3);
    session.wait(1000);

    expect(session.run(`${STATE} r4`).lines).toEqual(
      findRecordedBlock(RECORDING, `${STATE} r4`).lines,
    );
  });

  it('refuses --restart together with --rm', () => {
    const session = startSession();
    const line = 'docker run --rm --restart always alpine true';
    const block = findRecordedBlock(RECORDING, line);
    const run = session.run(line);

    expect(run.lines).toEqual(block.lines);
    expect(run.exitCode).toBe(block.exitCode);
    expect(session.run('docker run --rm --restart no alpine true').exitCode).toBe(0);
  });
});

describe('a container between two runs', () => {
  it.each([
    'docker exec crash ls',
    'docker top crash',
    'docker port crash',
    'docker pause crash',
    'docker rm crash',
    'docker start crash',
    'docker stats --no-stream crash',
    'docker diff crash',
    'docker unpause crash',
    'docker rename crash crash2',
    'docker update --restart always crash',
    'docker ps --filter status=running --format x',
    'docker stop crash',
  ])('answers "%s" as recorded', (command) => {
    const session = crashing();
    if (command.includes('--filter')) {
      expect(session.run(command).lines).toEqual([]);
      return;
    }
    const expected = recorded(session, command);
    const run = session.run(command);

    expect({ lines: run.lines, exitCode: run.exitCode }).toEqual(expected);
  });

  it('is listed by docker ps, with the exit code and the time of its last end', () => {
    const session = crashing();
    session.wait(1000);

    expect(session.run("docker ps --format '{{.Names}} {{.Status}}'").lines).toEqual([
      'crash Restarting (1) 1 second ago',
    ]);
    expect(session.run("docker ps --filter status=restarting --format '{{.Names}}'").lines).toEqual(
      ['crash'],
    );
  });

  it('shows its state in docker inspect', () => {
    const session = crashing();
    const { restarts } = containerNamed(session, 'crash');
    const command =
      "docker inspect --format '{{.State.Status}} {{.State.Running}} {{.State.Restarting}} {{.State.Pid}} {{.RestartCount}}' crash";
    const block = findRecordedBlock(RECORDING, command);

    expect(session.run(command).lines).toEqual(
      block.lines.map((line) => line.replace(/\d+$/, String(restarts.count))),
    );
    const network = "docker inspect --format '{{json .NetworkSettings.Networks.bridge}}' crash";
    const withoutId = (line: string) => line.replace(/"NetworkID":"[0-9a-f]{64}"/, 'NETWORK');
    expect(session.run(network).lines.map(withoutId)).toEqual(
      findRecordedBlock(RECORDING, network).lines.map(withoutId),
    );
  });

  it('refuses docker start -a', () => {
    const session = crashing();
    const block = findRecordedBlock(RECORDING, 'docker start -a r2');
    const run = session.run('docker start -a crash');
    const { id } = containerNamed(session, 'crash');

    expect(run.lines).toEqual(block.lines.map((line) => line.replace(/[0-9a-f]{64}/, id)));
    expect(run.exitCode).toBe(block.exitCode);
  });

  it('prints its logs with -f and does not wait', () => {
    const run = crashing().run('docker logs -f crash');

    expect(run.plan.attachment).toBeNull();
    expect(new Set(run.lines)).toEqual(new Set(['start']));
  });

  it('stays stopped after docker stop, with its last exit code and count', () => {
    const session = crashing();
    const { count } = containerNamed(session, 'crash').restarts;
    session.run('docker stop crash');
    session.wait(120_000);

    expect(session.run(`${STATE} crash`).lines).toEqual([`exited 1 ${String(count)}`]);
    session.run('docker start crash');
    expect(containerNamed(session, 'crash').restarts.count).toBe(1);
  });

  it('stays stopped after docker kill, and starts over after docker restart', () => {
    const session = crashing();
    session.run('docker restart crash');
    expect(containerNamed(session, 'crash').restarts.count).toBe(1);
    while (containerNamed(session, 'crash').status !== 'restarting') {
      session.wait(100);
    }
    expect(session.run('docker kill crash').lines).toEqual(['crash']);
    session.wait(60_000);
    expect(containerNamed(session, 'crash')).toMatchObject({ status: 'exited', exitCode: 1 });
  });

  it('goes with docker rm -f', () => {
    const session = crashing();
    expect(session.run('docker rm -f crash').lines).toEqual(['crash']);
    session.wait(60_000);
    expect(session.machine.containers).toEqual({});
  });

  it('stops trying once docker update takes the policy away', () => {
    const session = crashing();
    session.run('docker update --restart no crash');
    session.wait(120_000);
    expect(containerNamed(session, 'crash').status).toBe('exited');
  });
});

describe('stopping a running container that has a policy', () => {
  it('leaves it stopped after docker stop and docker kill', () => {
    const session = startSession('nginx:alpine');
    session.run('docker run -d --name one --restart always nginx:alpine');
    session.run('docker run -d --name two --restart always nginx:alpine');
    session.run('docker stop one');
    session.run('docker kill two');
    session.wait(60_000);

    expect(session.run(`${STATE} one`).lines).toEqual(['exited 0 0']);
    expect(session.run(`${STATE} two`).lines).toEqual(['exited 137 0']);
  });

  // redis was recorded by its status only here: "docker inspect" of volumes comes in phase 6.
  it.each([
    ['q1', 'docker run --name q1 --restart always nginx:alpine', 'running', 1],
    ['q2', 'docker run -it --name q2 --restart always nginx:alpine', 'running', 1],
    ['r5', 'docker run --name r5 --restart always redis:alpine', 'exited', 0],
    ['q3', 'docker run -it --name q3 --restart always redis:alpine', 'running', 1],
    [
      'q4',
      'docker run -it --name q4 --restart unless-stopped -e POSTGRES_PASSWORD=x postgres:17-alpine',
      'running',
      1,
    ],
  ])('answers Ctrl+C on %s as recorded', (name, line, status, count) => {
    const session = startSession(line.split(' ').at(-1) ?? '');
    session.runUntil(line, 'no such text');
    session.wait(1000);
    session.pressControlC();
    session.wait(2000);

    // q2 was recorded during its short wait, a moment before it ran again.
    const [recordedState] = findRecordedBlock(RECORDING, `${STATE} ${name}`).lines;
    expect(recordedState?.replace('restarting', 'running')).toBe(`${status} 0 ${String(count)}`);
    const container = containerNamed(session, name);
    expect(container.status).toBe(status);
    expect(container.restarts.count).toBe(count);
  });
});

it('catches up with a night of restarts in little time', () => {
  const session = crashing();
  session.wait(8 * 60 * 60 * 1000);
  expect(containerNamed(session, 'crash').restarts.count).toBeGreaterThan(450);
});
