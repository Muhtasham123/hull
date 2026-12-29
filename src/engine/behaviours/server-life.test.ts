import { readRecordedBlocks } from '../../../tests/real-output';
import { LineSession } from '../testing/line-session';

/*
 * How postgres and redis start and stop, against 14-starting-and-stopping.md. Times
 * change on every run, and so do the values postgres measured, so both sides are
 * compared without them.
 */

const FILE = '14-starting-and-stopping.md';
const POSTGRES = '-e POSTGRES_PASSWORD=secret postgres:17-alpine';

function withoutTimes(line: string): string {
  return line
    .replace(/^\d{4}-\d\d-\d\dT\S+Z ?/, '')
    .replace(/\d{4}-\d\d-\d\d \d\d:\d\d:\d\d/g, 'TIME')
    .replace(/TIME\.\d{3}/g, 'TIME')
    .replace(/\d\d [A-Z][a-z]{2} \d{4} \d\d:\d\d:\d\d\.\d{3}/, 'TIME')
    .replace(/signal-handler \(\d+\)/, 'signal-handler (TIME)')
    .replace(/RDB age \d+ seconds/, 'RDB age N seconds')
    .replace(/disk: \S+ seconds/, 'disk: N seconds')
    .trimEnd();
}

function recordedLines(command: string, index = 0): string[] {
  const block = readRecordedBlocks(FILE).filter((each) => each.command === command)[index];
  if (block === undefined) {
    throw new Error(`No recording ${String(index)} of "${command}".`);
  }
  return block.lines.map(withoutTimes);
}

function logs(session: LineSession, command: string): string[] {
  return session.run(command).lines.map(withoutTimes);
}

/** The first temporary server's checkpoint took another time in every recording. */
function withoutMeasurements(lines: string[]): string[] {
  return lines.map((line) => line.replace(/write=.*/, 'MEASURED').replace(/lsn=.*/, ''));
}

function startPostgres(name: string, image = POSTGRES): LineSession {
  const session = new LineSession();
  session.run(`docker run -d --name ${name} ${image}`);
  return session;
}

describe('postgres in a container', () => {
  it('logs its whole setup, and then answers psql', () => {
    const session = startPostgres('pg2');
    const early = session.run("docker exec pg2 psql -U postgres -c 'select 1'");
    expect(early.exitCode).toBe(2);
    expect(logs(session, 'docker logs pg2')).not.toContain('server started');

    session.wait(10_000);
    expect(logs(session, 'docker logs pg2')).toEqual(recordedLines('docker logs pg2'));
    const answer = session.run("docker exec pg2 psql -U postgres -c 'select 1'");
    expect(answer.exitCode).toBe(0);
    expect(answer.lines.map((line) => line.trimEnd()).slice(0, 4)).toEqual(
      recordedLines("docker exec pg2 psql -U postgres -c 'select 1'").slice(0, 4),
    );
  });

  it.each([
    ['pg2', POSTGRES],
    ['pg18', '-e POSTGRES_PASSWORD=secret postgres'],
  ])('shuts down, starts again, and repairs its files after a kill: %s', (name, image) => {
    const session = startPostgres(name, image);
    session.wait(10_000);
    expect(session.run(`docker stop ${name}`).exitCode).toBe(0);
    const stopped = logs(session, `docker logs --tail 9 ${name}`);
    expect(stopped).toEqual(recordedLines(`docker logs --tail 9 ${name}`));
    expect(session.run('docker ps -a --format {{.Status}}').text).toContain('Exited (0)');

    session.run(`docker start ${name}`);
    session.wait(2000);
    expect(logs(session, `docker logs --tail 9 ${name}`)).toEqual(
      recordedLines(`docker logs -t --tail 14 ${name}`).slice(-9),
    );

    session.run(`docker kill ${name}`);
    session.run(`docker start ${name}`);
    session.wait(3000);
    expect(logs(session, `docker logs --tail 14 ${name}`)).toEqual(
      recordedLines(`docker logs --tail 14 ${name}`),
    );
  });

  it('names the time of the stop and of the last start as they were in this container', () => {
    const session = startPostgres('pg2');
    session.wait(10_000);
    session.run('docker stop pg2');
    const container = Object.values(session.machine.containers)[0];
    const stoppedAt = new Date(container?.finishedAtMs ?? 0).toISOString().slice(11, 19);
    session.wait(60_000);
    session.run('docker start pg2');
    session.wait(2000);
    const text = session.run('docker logs --tail 2 pg2').text;
    expect(text).toContain(`was shut down at 2027-01-01 ${stoppedAt} UTC\n`);
  });

  it('ignores a stop during the setup, and does not guess how it goes on after that', () => {
    const session = startPostgres('c3');
    session.wait(1000);
    session.run('docker stop c3');
    expect(session.run('docker ps -a --format {{.Status}}').text).toContain('Exited (137)');
    // The lines of the rest of the setup were never written.
    expect(session.run('docker logs c3').text).not.toContain('server started');
    expect(session.run('docker start c3').text).toContain('setup was interrupted');
  });

  it.each(['itpg', 'itpglatest'])('prints in the order of a terminal with -it: %s', (name) => {
    const image = name === 'itpg' ? POSTGRES : '-e POSTGRES_PASSWORD=secret postgres';
    const command = `docker run -it --name ${name} ${image}`;
    const printed = new LineSession().run(command).lines.map(withoutTimes);
    const recorded = recordedLines(command);
    const end = recorded.findIndex((line) => line.startsWith('^C'));
    expect(withoutMeasurements(printed.slice(-end))).toEqual(
      withoutMeasurements(recorded.slice(0, end)),
    );
  });
});

describe('redis in a container', () => {
  it.each([
    ['c1', 'redis:alpine'],
    ['c2', 'redis'],
  ])('saves its data on a stop and loads it on the next start: %s', (name, image) => {
    const session = new LineSession();
    session.run(`docker run -d --name ${name} ${image}`);
    session.wait(2000);
    session.run(`docker stop ${name}`);
    expect(logs(session, `docker logs --tail 8 ${name}`)).toEqual(
      recordedLines(`docker logs --tail 8 ${name}`),
    );

    session.run(`docker start ${name}`);
    session.wait(2000);
    const isLoading = (line: string) => /RDB|DB loaded|Ready|WARNING/.test(line);
    expect(logs(session, `docker logs --tail 80 ${name}`).filter(isLoading).slice(-7)).toEqual(
      recordedLines(`docker logs --tail 80 ${name}`).filter(isLoading).slice(-7),
    );
  });

  it('has nothing to load after a kill, when it never saved', () => {
    const session = new LineSession();
    session.run('docker run -d --name c1 redis:alpine');
    session.run('docker kill c1');
    session.run('docker start c1');
    session.wait(2000);
    expect(session.run('docker logs c1').text).not.toContain('Loading RDB');
  });

  it('draws its logo in a terminal', () => {
    const command = 'docker run -it --name itredis redis:alpine';
    const printed = new LineSession().run(command).lines.map(withoutTimes);
    const recorded = recordedLines(command);
    const from = recorded.findIndex((line) => line.includes('_._'));
    const start = printed.findIndex((line) => line.includes('_._'));
    expect(printed.slice(start, start + 18)).toEqual(recorded.slice(from, from + 18));
  });
});
