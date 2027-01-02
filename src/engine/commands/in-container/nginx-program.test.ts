import { readRecordedBlocks } from '../../../../tests/real-output';
import { LineSession } from '../../testing/line-session';

const FILE = '22-memory-settings-and-paths.md';

/** The time and the process ID are different on every run. */
function withoutChangingParts(text: string): string {
  return text.replace(/^\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d/, 'TIME').replace(/\] \d+#\d+:/, '] PID:');
}

describe.each([
  ['web1', 'nginx:alpine'],
  ['web2', 'nginx'],
])('nginx -t in %s, a container of %s', (name, image) => {
  const recorded = readRecordedBlocks(FILE).filter(({ command }) =>
    command.startsWith(`docker exec ${name} `),
  );

  it('prints what was recorded, while the settings are fine and after each mistake', () => {
    const session = new LineSession({ terminalColumns: 200 });
    session.run(`docker run -d --name ${name} ${image}`);
    expect(recorded).toHaveLength(9);
    for (const { command, lines, exitCode } of recorded) {
      const result = session.run(command);
      expect({ command, exitCode: result.exitCode }).toEqual({ command, exitCode });
      expect(result.lines.map(withoutChangingParts)).toEqual(lines.map(withoutChangingParts));
    }
  });

  it('leaves the running nginx alone, as its log shows', () => {
    const session = new LineSession({ terminalColumns: 200 });
    session.run(`docker run -d --name ${name} ${image}`);
    const before = session.run(`docker logs ${name}`).lines;
    session.run(`docker exec ${name} nginx -t`);
    expect(session.run(`docker logs ${name}`).lines).toEqual(before);
  });
});

it.each(['nginx -s reload', 'nginx -T', 'nginx -t -c /tmp/other.conf'])(
  'says that %s is not supported',
  (command) => {
    const session = new LineSession();
    session.run('docker run -d --name web nginx:alpine');
    const result = session.run(`docker exec web ${command}`);
    expect(result.lines[0]).toContain('This simulator does not support `nginx');
  },
);

it('says so when nginx -t is the command of a new container', () => {
  const result = new LineSession().run('docker run nginx:alpine nginx -t');
  expect(result.text).toContain('does not support');
});

it('says so for another user, whose run fails in real life for lack of permission', () => {
  const session = new LineSession();
  session.run('docker run -d --name web nginx:alpine');
  const result = session.run('docker exec -u nginx web nginx -t');
  expect(result.lines[0]).toContain('does not support');
});
