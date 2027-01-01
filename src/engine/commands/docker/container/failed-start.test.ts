import { readRecordedBlocks } from '../../../../../tests/real-output';
import { DockerSession, withoutHints } from '../../../testing/docker-session';
import { LineSession } from '../../../testing/line-session';

/*
 * Containers that Docker could not start, compared with
 * docs/real-output/21-starts-loops-and-ports.md.
 */

const BLOCKS = readRecordedBlocks('21-starts-loops-and-ports.md');

/** IDs are made up, IPv6 is not simulated, and the recording computer was slow. */
function comparable(lines: readonly string[]): string[] {
  return lines.map((line) =>
    line
      .replace(/\b[0-9a-f]{64}\b/g, '<id>')
      .replace(/^[0-9a-f]{12} /, '<id> ')
      .replace(/, \[::\]:\d+->80\/tcp/, '')
      .replace(/(?:About an? |Less than a |\d+ )(?:seconds?|minutes?)( ago)?/g, '<time>$1')
      .replace(/ {2,}/g, '  '),
  );
}

/** Types every recorded command from "first" up to "last" and compares what comes back. */
function expectSameAsRecorded(
  session: DockerSession,
  first: string,
  last: string,
  isSkipped: (command: string) => boolean = () => false,
): void {
  const start = BLOCKS.findIndex(({ command }) => command === first);
  const end = BLOCKS.findIndex(({ command }, index) => index >= start && command === last);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  for (const block of BLOCKS.slice(start, end + 1)) {
    if (isSkipped(block.command)) {
      continue;
    }
    const result = session.run(block.command);
    session.wait(1000);
    expect({
      command: block.command,
      lines: comparable(withoutHints(result.lines)),
      exitCode: result.exitCode,
    }).toEqual({
      command: block.command,
      lines: comparable(block.lines),
      exitCode: block.exitCode,
    });
  }
}

function sessionWithImages(): DockerSession {
  const session = new DockerSession({ terminalColumns: 200 });
  session.run('docker pull alpine');
  session.run('docker pull nginx:alpine');
  return session;
}

describe('a container whose program is not in the image', () => {
  it('never runs, in every way to start it, as recorded', () => {
    expectSameAsRecorded(
      sessionWithImages(),
      'docker run --name a alpine nosuch',
      'docker rm broken broken2 broken4',
      // Two filters together are not simulated.
      (command) => command.includes('--filter'),
    );
  });

  it.each(['docker run --name broken alpine nosuch', 'docker run -d --name broken alpine nosuch'])(
    'is not running at any moment of: %s',
    (line) => {
      const session = new LineSession();
      session.run('docker pull alpine');
      const { plan } = session.run(line);
      const events = plan.steps.flatMap((step) => step.events.map(({ type }) => type));
      expect(events).toContain('container.start-failed');
      expect(events).not.toContain('container.started');
      const again = session.run('docker start broken').plan;
      const eventsAgain = again.steps.flatMap((step) => step.events.map(({ type }) => type));
      expect(eventsAgain).not.toContain('container.started');
      session.wait(600_000);
      expect(Object.values(session.machine.containers)).toMatchObject([
        { status: 'created', exitCode: 127, startedAtMs: null, endpoints: [] },
      ]);
    },
  );

  it('is removed at once with --rm', () => {
    const session = new LineSession();
    expect(session.run('docker run --rm alpine nosuch').exitCode).toBe(127);
    expect(session.machine.containers).toEqual({});
  });
});

describe('a container whose port is taken when it starts', () => {
  it('stays as it was and starts once the port is free, as recorded', () => {
    expectSameAsRecorded(
      sessionWithImages(),
      'docker run -d --name first -p 9090:80 nginx:alpine',
      'docker create --name x alpine',
      // The process ID and the exact times of a running container are made up.
      (command) => command.includes('{{json .State}}'),
    );
  });

  it('shows the code and the reason in docker inspect', () => {
    const session = sessionWithImages();
    session.run('docker run -d --name web -p 8080:80 nginx:alpine');
    session.run('docker run -d --name second -p 8080:80 nginx:alpine');
    const shown = session.run(`docker inspect second --format '{{json .State}}'`);
    const recorded = BLOCKS.find(({ command }) => command.startsWith('docker inspect second'));
    expect(comparable(shown.lines)).toEqual(comparable(recorded?.lines ?? []));
  });

  it('keeps the exit code of a run that failed by itself', () => {
    expectSameAsRecorded(
      sessionWithImages(),
      'docker run --name report -p 9091:80 alpine sh -c "exit 3"',
      'docker start report',
    );
  });
});
