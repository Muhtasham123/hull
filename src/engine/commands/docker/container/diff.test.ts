import { readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { DockerSession } from '../../../testing/docker-session';

const TOOLS = '11-container-tools.md';
const ADVANCED = '03-build-and-advanced.md';

/** Every recorded block of a command in 11-container-tools.md, in the order recorded. */
function recordedBlocks(command: string, file = TOOLS): RecordedBlock[] {
  return readRecordedBlocks(file).filter((block) => block.command === command);
}

/** Real Docker prints the lines in no fixed order; the simulator sorts them folder by folder. */
function sortedLikeTheSimulator(lines: readonly string[]): string[] {
  return [...lines].sort((first, second) => {
    const firstParts = first.slice(2).split('/');
    const secondParts = second.slice(2).split('/');
    for (let index = 0; index < Math.min(firstParts.length, secondParts.length); index += 1) {
      const firstPart = firstParts[index] ?? '';
      const secondPart = secondParts[index] ?? '';
      if (firstPart !== secondPart) {
        return firstPart < secondPart ? -1 : 1;
      }
    }
    return firstParts.length - secondParts.length;
  });
}

function expectLikeRecorded(session: DockerSession, block: RecordedBlock | undefined): void {
  if (block === undefined) {
    throw new Error('The recording is missing.');
  }
  const result = session.run(block.command);
  expect({ command: block.command, lines: result.lines, exitCode: result.exitCode }).toEqual({
    command: block.command,
    lines: sortedLikeTheSimulator(block.lines),
    exitCode: block.exitCode,
  });
}

function startSession(): DockerSession {
  const session = new DockerSession({ nowMs: Date.UTC(2026, 11, 28, 18, 5, 53) });
  for (const image of [
    'nginx:alpine',
    'nginx',
    'redis:alpine',
    'redis',
    'postgres:17-alpine',
    'postgres',
    'alpine',
    'alpine:3.24',
    'busybox',
    'ubuntu',
    'ubuntu:24.04',
    'hello-world',
  ]) {
    session.run(`docker pull ${image}`);
  }
  return session;
}

describe('docker diff', () => {
  it('shows what each catalogue image changes as it starts', () => {
    const session = startSession();
    for (const command of [
      'docker run -d --name web -p 8080:80 nginx:alpine',
      'docker run -d --name ng nginx',
      'docker run -d --name rd redis:alpine',
      'docker run -d --name rdl redis',
      'docker run -d --name pg -e POSTGRES_PASSWORD=secret postgres:17-alpine',
      'docker run -d --name pgl -e POSTGRES_PASSWORD=secret postgres',
      'docker run -d --name al alpine sleep 1000',
      'docker run -d --name al324 alpine:3.24 sleep 1000',
      'docker run -d --name bb busybox sleep 1000',
      'docker run -d --name ub ubuntu sleep 1000',
      'docker run -d --name ub24 ubuntu:24.04 sleep 1000',
      'docker create --name made alpine',
      'docker run --name hw hello-world',
    ]) {
      session.run(command);
    }
    session.wait(15_000);

    // The first recording of "docker diff web" happens to be in path order already.
    expect(session.run('docker diff web').lines).toEqual(
      recordedBlocks('docker diff web')[0]?.lines,
    );
    for (const name of ['web', 'ng', 'rd', 'rdl', 'pg', 'pgl', 'al', 'al324', 'bb', 'ub', 'ub24']) {
      expectLikeRecorded(session, recordedBlocks(`docker diff ${name}`)[0]);
    }
    expectLikeRecorded(session, recordedBlocks('docker diff made')[0]);
    expectLikeRecorded(session, recordedBlocks('docker diff hw')[0]);
    expectLikeRecorded(session, recordedBlocks('docker diff nope')[0]);
  });

  it('writes the files nginx and postgres write, with their recorded modes and owners', () => {
    const session = startSession();
    session.run('docker run -d --name web -p 8080:80 nginx:alpine');
    session.run('docker run -d --name pg -e POSTGRES_PASSWORD=secret postgres:17-alpine');
    session.wait(5000);

    // The recordings do not keep blank lines at the end; default.conf ends with one.
    const config = session.run('docker exec web cat /etc/nginx/conf.d/default.conf').lines;
    expect(config.at(-1)).toBe('');
    expect(config.slice(0, -1)).toEqual(
      recordedBlocks('docker exec web cat /etc/nginx/conf.d/default.conf')[0]?.lines,
    );
    expect(session.run('docker exec web cat /run/nginx.pid').lines).toEqual(['1']);
    const listing = session.run('docker exec web ls -l /var/cache/nginx').lines;
    expect(listing.slice(1).map((line) => line.split(/\s+/).slice(0, 4).join(' '))).toEqual(
      Array.from({ length: 5 }, () => 'drwx------ 2 nginx root'),
    );
    const pg = Object.values(session.machine.containers).find(
      (container) => container.name === 'pg',
    );
    expect(pg?.writableLayer['/run/postgresql/.s.PGSQL.5432']).toMatchObject({
      mode: 'srwxrwxrwx',
      owner: 'postgres',
    });
    expect(pg?.writableLayer['/run/postgresql/.s.PGSQL.5432.lock']).toMatchObject({
      mode: '-rw-------',
      sizeBytes: 59,
    });
  });

  it('loses the pid file, socket and lock on a clean stop, and gets them back on start', () => {
    const session = startSession();
    session.run('docker run -d --name ng nginx');
    session.run('docker run -d --name pgl -e POSTGRES_PASSWORD=secret postgres');
    session.wait(15_000);
    session.run('docker stop ng pgl');

    const [afterStopNg, afterStartNg, afterKillNg] = recordedBlocks('docker diff ng').slice(1);
    const [afterStopPgl, afterStartPgl, afterKillPgl] = recordedBlocks('docker diff pgl').slice(1);
    expectLikeRecorded(session, afterStopNg);
    expectLikeRecorded(session, afterStopPgl);
    session.run('docker start ng pgl');
    session.wait(5000);
    expectLikeRecorded(session, afterStartNg);
    expectLikeRecorded(session, afterStartPgl);
    session.run('docker kill ng');
    session.run('docker kill pgl');
    expectLikeRecorded(session, afterKillNg);
    expectLikeRecorded(session, afterKillPgl);
  });

  it('shows files a command added, changed and deleted', () => {
    const session = startSession();
    session.run('docker run -d --name al alpine sleep 1000');
    session.run('docker exec al touch /tmp/hello');
    session.run('docker exec al mkdir /tmp/new');
    session.run('docker exec al touch /tmp/new/inside');
    session.run('docker exec al rm /etc/motd');

    expect(session.run('docker diff al').lines).toEqual([
      'C /etc',
      'D /etc/motd',
      'C /tmp',
      'A /tmp/hello',
      'A /tmp/new',
      'A /tmp/new/inside',
    ]);
  });

  it('prints nothing for a container that changed nothing, as in file 03', () => {
    const session = startSession();
    session.run('docker run -d --name lim --memory 64m --cpus 0.5 alpine sleep 100');

    expectLikeRecorded(session, recordedBlocks('docker diff lim', ADVANCED)[0]);
  });

  it('is also docker container diff', () => {
    const session = startSession();
    session.run('docker create --name made alpine');

    expect(session.run('docker container diff made')).toMatchObject({ lines: [], exitCode: 0 });
  });
});
