import { readRecordedBlocks } from '../../../../tests/real-output';
import { LineSession } from '../../testing/line-session';

/*
 * A loop that never waits, compared with docs/real-output/22-memory-settings-and-paths.md.
 */

const LOOP = 'sh -c "while true; do :; done"';
const CPU = "--format '{{.CPUPerc}}'";

function sessionWithImages(): LineSession {
  const session = new LineSession();
  for (const image of ['alpine', 'nginx']) {
    session.run(`docker pull ${image}`);
  }
  return session;
}

function cpuOf(session: LineSession, name: string): number {
  const [text = ''] = session.run(`docker stats --no-stream ${CPU} ${name}`).lines;
  return Number(text.replace('%', ''));
}

/** The lowest and the highest CPU share recorded for a container. */
function recordedCpu(name: string): [number, number] {
  const shares = readRecordedBlocks('22-memory-settings-and-paths.md')
    .filter(({ command }) => command === `docker stats --no-stream ${name}`)
    .flatMap(({ lines }) => /(\d+\.\d+)%/.exec(lines[1] ?? '')?.[1] ?? []);
  const values = shares.map(Number);
  return [Math.min(...values), Math.max(...values)];
}

describe('a busy loop', () => {
  it('takes one CPU, as recorded', () => {
    const session = sessionWithImages();
    session.run(`docker run -d --name busy alpine ${LOOP}`);
    session.wait(60_000);
    const [lowest, highest] = recordedCpu('busy');
    expect(cpuOf(session, 'busy')).toBeGreaterThanOrEqual(lowest);
    expect(cpuOf(session, 'busy')).toBeLessThanOrEqual(highest);
    expect(session.run('docker logs busy').text).toBe('');
    expect(session.run('docker top busy').lines[1]).toContain('sh -c while true; do :; done');
  });

  it('is slowed by --cpus and goes on, also after docker update', () => {
    const session = sessionWithImages();
    session.run(`docker run -d --name half --cpus 0.5 alpine ${LOOP}`);
    expect(cpuOf(session, 'half')).toBe(49.91);
    session.run('docker update --cpus 0.25 half');
    expect(cpuOf(session, 'half')).toBeCloseTo(24.96, 1);
    session.wait(600_000);
    expect(session.run("docker inspect half --format '{{.State.Status}}'").lines).toEqual([
      'running',
    ]);
    session.run('docker pause half');
    expect(cpuOf(session, 'half')).toBe(0);
  });

  it('works in an image with a start script, and with more CPUs than it can use', () => {
    const session = sessionWithImages();
    session.run(`docker run -d --name two --cpus 2 nginx ${LOOP}`);
    expect(cpuOf(session, 'two')).toBe(99.82);
  });

  it('is ended by force, which is not a full memory', () => {
    const session = sessionWithImages();
    session.run(`docker run -d --name busy --memory 64m alpine ${LOOP}`);
    session.run('docker stop -t 1 busy');
    expect(
      session.run("docker inspect busy --format '{{.State.ExitCode}} {{.State.OOMKilled}}'").lines,
    ).toEqual(['137 false']);
  });

  it('is not supported when it would fill the log', () => {
    const result = sessionWithImages().run('docker run alpine sh -c "while true; do echo x; done"');
    expect(result.text).toContain('This simulator does not support');
  });

  it('knows ":" only inside a shell', () => {
    const session = sessionWithImages();
    expect(session.run('docker run alpine sh -c ": && echo ok"').lines).toEqual(['ok']);
    expect(session.run('docker run alpine :').exitCode).toBe(127);
  });
});
