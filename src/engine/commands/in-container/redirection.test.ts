import { readRecordedBlocks } from '../../../../tests/real-output';
import { LineSession } from '../../testing/line-session';

/*
 * ">" and ">>" inside "sh -c", compared with
 * docs/real-output/22-memory-settings-and-paths.md.
 */

// The "docker exec" ones prepare "nginx -t" and are played in nginx-program.test.ts.
const RECORDED_LINES = readRecordedBlocks('22-memory-settings-and-paths.md').filter(({ command }) =>
  /^docker run .* (sh|bash) -c '.*>/.test(command),
);
/** Reading with "<" and "1>&2" are not simulated, in a typed line neither. */
const NOT_SIMULATED = / < |1>&2/;

function sessionWithImages(): LineSession {
  const session = new LineSession();
  for (const image of ['alpine', 'nginx', 'ubuntu']) {
    session.run(`docker pull ${image}`);
  }
  return session;
}

/** "ls -l" shows the minute the recording was made. */
function withoutTimes(lines: readonly string[]): string[] {
  return lines.map((line) => line.replace(/[A-Z][a-z]{2} +\d+ \d\d:\d\d/, 'DATE'));
}

describe('redirection inside sh -c', () => {
  it.each(RECORDED_LINES.filter(({ command }) => !NOT_SIMULATED.test(command)))(
    'prints what was recorded: $command',
    ({ command, lines, exitCode }) => {
      const result = sessionWithImages().run(command);
      expect({ lines: withoutTimes(result.lines), exitCode: result.exitCode }).toEqual({
        lines: withoutTimes(lines),
        exitCode,
      });
    },
  );

  it('keeps the file in the container, and its text out of the log', () => {
    const session = sessionWithImages();
    session.run("docker run --name note alpine sh -c 'echo hi > /a.txt; echo shown'");
    expect(session.run('docker logs note').lines).toEqual(['shown']);
    expect(session.run('docker diff note').lines).toContain('A /a.txt');
    session.run('docker cp note:/a.txt a.txt');
    expect(session.run('cat a.txt').lines).toEqual(['hi']);
  });

  it('works in docker exec, also with a variable in the path', () => {
    const session = sessionWithImages();
    session.run('docker run -d --name web nginx');
    session.run('docker exec -e NAME=note web sh -c \'echo "<h1>Hi</h1>" > /$NAME.html\'');
    expect(session.run('docker exec web cat /note.html').lines).toEqual(['<h1>Hi</h1>']);
  });

  it('writes the file again in each round of an endless loop', () => {
    const session = sessionWithImages();
    session.run(
      'docker run -d --name loop alpine sh -c "while true; do echo round >> /a.txt; sleep 2; done"',
    );
    session.wait(5000);
    expect(session.run('docker exec loop cat /a.txt').lines.length).toBeGreaterThanOrEqual(3);
  });

  it.each([
    "sh -c 'echo hi | wc -c > /a.txt'",
    "sh -c 'cat < /etc/hostname'",
    "sh -c 'echo hi > /dev/stderr'",
  ])('says so when it cannot: %s', (program) => {
    const result = sessionWithImages().run(`docker run alpine ${program}`);
    expect(result.text).toContain('This simulator does not support');
    expect(result.exitCode).toBe(1);
  });
});
