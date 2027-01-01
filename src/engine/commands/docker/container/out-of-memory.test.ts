import { findRecordedBlock } from '../../../../../tests/real-output';
import { LineSession } from '../../../testing/line-session';

/*
 * Containers that use more memory than they may, compared with
 * docs/real-output/22-memory-settings-and-paths.md.
 */

const RECORDING = '22-memory-settings-and-paths.md';
const STATE = "--format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'";

function sessionWithImages(): LineSession {
  const session = new LineSession();
  for (const image of ['alpine', 'nginx', 'ubuntu']) {
    session.run(`docker pull ${image}`);
  }
  return session;
}

function stateOf(session: LineSession, name: string): string | undefined {
  return session.run(`docker inspect ${name} ${STATE}`).lines[0];
}

function expectAsRecorded(session: LineSession, line: string): void {
  const recorded = findRecordedBlock(RECORDING, line);
  const { lines, exitCode } = session.run(line);
  // The recording joined the two streams in another order.
  expect({ lines: [...lines].sort(), exitCode }).toEqual({
    lines: [...recorded.lines].sort(),
    exitCode: recorded.exitCode,
  });
}

describe('a container that runs out of memory', () => {
  it('is killed in the foreground, and inspect says why', () => {
    const session = sessionWithImages();
    expectAsRecorded(session, 'docker run --name big --memory 64m alpine tail /dev/zero');
    expect(stateOf(session, 'big')).toBe('exited 137 true');
    expectAsRecorded(session, 'docker logs big');
    expectAsRecorded(session, 'docker start -a big');
    expect(stateOf(session, 'big')).toBe('exited 137 true');
  });

  it('is killed the same way inside sh -c, where a waiting shell says "Killed"', () => {
    const session = sessionWithImages();
    expectAsRecorded(session, 'docker run --name shell --memory 64m alpine sh -c "tail /dev/zero"');
    expect(stateOf(session, 'shell')).toBe('exited 137 true');
    expectAsRecorded(
      session,
      'docker run --name after --memory 64m alpine sh -c "tail /dev/zero; echo after"',
    );
    expect(stateOf(session, 'after')).toBe('exited 0 true');
    expectAsRecorded(session, 'docker run --name dash --memory 64m nginx sh -c "tail /dev/zero"');
    expect(stateOf(session, 'dash')).toBe('exited 137 true');
  });

  it('runs for a while in the background before it is killed', () => {
    const session = sessionWithImages();
    session.run('docker run -d --name back --memory 64m alpine tail /dev/zero');
    expect(stateOf(session, 'back')).toBe('running 0 false');
    session.wait(5000);
    expect(stateOf(session, 'back')).toBe('exited 137 true');

    session.run('docker start back');
    expect(stateOf(session, 'back')).toBe('running 0 false');
    session.wait(5000);
    expect(stateOf(session, 'back')).toBe('exited 137 true');
  });

  it('is started again by its restart policy, and killed again', () => {
    const session = sessionWithImages();
    session.run(
      'docker run -d --name few --memory 64m --restart on-failure:3 alpine tail /dev/zero',
    );
    session.run('docker run -d --name loop --memory 64m --restart always alpine tail /dev/zero');
    session.wait(60_000);
    const format = "--format '{{.RestartCount}} {{.State.ExitCode}} {{.State.OOMKilled}}'";
    expect(session.run(`docker inspect few ${format}`).lines).toEqual(['3 137 true']);
    const count = session.run("docker inspect loop --format '{{.RestartCount}}'").lines[0];
    expect(Number(count)).toBeGreaterThan(3);
  });

  it('is not marked when somebody ends it by force', () => {
    const session = sessionWithImages();
    for (const line of [
      'docker run -d --name killed --memory 64m alpine sleep 600',
      'docker run -d --name stopped --memory 64m alpine sleep 600',
      'docker kill killed',
      'docker stop -t 1 stopped',
    ]) {
      session.run(line);
    }
    expect(stateOf(session, 'killed')).toBe('exited 137 false');
    expect(stateOf(session, 'stopped')).toBe('exited 137 false');
  });

  it('goes on when only a program of docker exec is killed, and is marked until its next start', () => {
    const session = sessionWithImages();
    session.run('docker run -d --name host --memory 64m alpine sleep 600');
    expectAsRecorded(session, 'docker exec host tail /dev/zero');
    expect(stateOf(session, 'host')).toBe('running 0 true');
    session.run('docker kill host');
    expect(stateOf(session, 'host')).toBe('exited 137 true');
    session.run('docker start host');
    expect(stateOf(session, 'host')).toBe('running 0 false');
  });

  it('says what it does not know, instead of filling the whole computer', () => {
    const session = sessionWithImages();
    for (const [line, what] of [
      ['docker run alpine tail /dev/zero', 'without a memory limit'],
      ['docker run alpine sh -c "tail /dev/zero"', "sh -c 'tail /dev/zero'"],
      ['docker run --memory 64m ubuntu tail /dev/zero', 'tail /dev/zero in ubuntu:latest'],
    ] as const) {
      const { text } = session.run(line);
      expect(text).toContain('does not support');
      expect(text).toContain(what);
    }
    session.run('docker run -d --name back --memory 64m alpine tail /dev/zero');
    expect(session.run('docker stats --no-stream back').text).toContain('does not support');
  });
});
