import { readRecordedBlocks } from '../../../../../tests/real-output';
import { LineSession } from '../../../testing/line-session';

/*
 * "docker inspect --format" of containers with a volume, compared with
 * docs/real-output/22-memory-settings-and-paths.md.
 */

const BLOCKS = readRecordedBlocks('22-memory-settings-and-paths.md').filter(({ command }) =>
  command.startsWith('docker inspect db3 '),
);

function databaseSession(): LineSession {
  const session = new LineSession({ terminalColumns: 200 });
  session.run('docker pull postgres');
  session.run('docker run -d --name db3 -e POSTGRES_PASSWORD=secret postgres');
  return session;
}

/**
 * The process ID and the start time belong to the computer of the recording, which also left
 * out empty lines at the end.
 */
function withoutOwnValues(lines: readonly string[]): string[] {
  const text = lines.join('\n').trimEnd();
  return text
    .split('\n')
    .map((line) =>
      line.replace(/"Pid":\d+/, '"Pid":1').replace(/"StartedAt":"[^"]+"/, '"StartedAt":""'),
    );
}

describe('docker inspect of a container with a volume', () => {
  it.each(BLOCKS.filter(({ command }) => !command.includes('.Mounts')))(
    'reads a field as recorded: $command',
    ({ command, lines, exitCode }) => {
      const result = databaseSession().run(command);
      expect({ lines: withoutOwnValues(result.lines), exitCode: result.exitCode }).toEqual({
        lines: withoutOwnValues(lines),
        exitCode,
      });
    },
  );

  it.each([
    'docker inspect db3',
    'docker inspect --format json db3',
    "docker inspect --format '{{json .}}' db3",
    "docker inspect --format '{{json .Mounts}}' db3",
    "docker inspect --format '{{.Mounts}}' db3",
    "docker inspect --format '{{range .Mounts}}{{.Name}}{{end}}' db3",
  ])('says that the volume is not simulated yet: %s', (line) => {
    const result = databaseSession().run(line);
    expect(result.text).toContain('This simulator does not support');
    expect(result.exitCode).toBe(1);
  });

  it('works for redis too', () => {
    const session = new LineSession();
    session.run('docker pull redis');
    session.run('docker run -d --name cache redis');
    expect(session.run("docker inspect cache --format '{{.State.Status}}'").lines).toEqual([
      'running',
    ]);
  });
});
