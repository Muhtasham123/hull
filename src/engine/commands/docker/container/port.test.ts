import { findRecordedBlock, readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { DockerSession } from '../../../testing/docker-session';

const FIRST = '01-images-containers-volumes-networks.md';
const CONTAINERS = '08-containers.md';
const TOOLS = '11-container-tools.md';
const FLAGS = '06-help-and-flags.md';

/** The recordings of files 08 and 11 also bind every port on IPv6, which the simulated host has not. */
function withoutIpv6(block: RecordedBlock): { lines: string[]; exitCode: number } {
  return { lines: block.lines.filter((line) => !line.includes('[::]')), exitCode: block.exitCode };
}

function startSession(): DockerSession {
  const session = new DockerSession({ nowMs: Date.UTC(2026, 11, 28, 18, 5, 0) });
  session.run('docker pull nginx:alpine');
  session.run('docker pull alpine');
  return session;
}

function expectRecorded(session: DockerSession, file: string, command: string): void {
  const result = session.run(command);
  expect({ command, lines: result.lines, exitCode: result.exitCode }).toEqual({
    command,
    ...withoutIpv6(findRecordedBlock(file, command)),
  });
}

describe('docker port', () => {
  it('lists the one published port of web, as in file 01', () => {
    const session = startSession();
    session.run('docker run -d --name web -p 8080:80 nginx:alpine');

    expectRecorded(session, FIRST, 'docker port web');
  });

  it('answers for one private port and says when it is not published, as in file 08', () => {
    const session = startSession();
    session.run('docker run -d --name web -p 8080:80 nginx:alpine');

    for (const command of [
      'docker port web',
      'docker port web 80',
      'docker port web 80/tcp',
      'docker port web 81',
      'docker port web 80/udp',
    ]) {
      expectRecorded(session, CONTAINERS, command);
    }
  });

  it('sorts several ports by number and keeps the host address of each', () => {
    const session = startSession();
    session.run('docker run -d --name al alpine sleep 1000');
    session.run('docker create --name made alpine');
    session.run(
      'docker run -d --name multi -p 8081:80 -p 127.0.0.1:8443:443 -p 5353:53/udp nginx:alpine',
    );

    for (const command of [
      'docker port al',
      'docker port made',
      'docker port nope',
      'docker port multi',
      'docker port multi 443',
      'docker port multi 53/udp',
      'docker port multi 53',
    ]) {
      expectRecorded(session, TOOLS, command);
    }
  });

  it('shows nothing once the container has stopped', () => {
    const session = startSession();
    session.run(
      'docker run -d --name multi -p 8081:80 -p 127.0.0.1:8443:443 -p 5353:53/udp nginx:alpine',
    );
    session.run('docker stop multi');
    const afterStop = readRecordedBlocks(TOOLS).filter(
      (block) => block.command === 'docker port multi',
    )[1];

    expect(afterStop?.lines).toEqual([]);
    expect(session.run('docker port multi')).toMatchObject({ lines: [], exitCode: 0 });
  });

  it('is also docker container port', () => {
    const session = startSession();
    session.run('docker run -d --name web -p 8080:80 nginx:alpine');

    expect(session.run('docker container port web').lines).toEqual(['80/tcp -> 0.0.0.0:8080']);
  });

  it('prints the recorded errors for a wrong number of arguments', () => {
    const session = startSession();

    for (const command of ['docker port', 'docker port a b c']) {
      expectRecorded(session, FLAGS, command);
    }
  });

  it('says so for a private port it cannot read', () => {
    const session = startSession();
    session.run('docker run -d --name web -p 8080:80 nginx:alpine');
    const result = session.run('docker port web 80-81');

    expect(result.exitCode).toBe(1);
    expect(result.lines[0]).toContain('does not support');
  });
});
