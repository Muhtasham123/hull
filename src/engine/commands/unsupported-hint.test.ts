import { LineSession } from '../testing/line-session';

/** Types a line the simulator does not have, and returns the hint under the message. */
function hintAfter(session: LineSession, line: string): string {
  const [message = '', hint = ''] = session.run(line).lines;
  expect(message).toContain('This simulator does not support');
  return hint;
}

describe('the hint under a "not supported" message', () => {
  it('names a command that works on the host', () => {
    const session = new LineSession();
    expect(hintAfter(session, 'docker plugin install x')).toBe(
      'hint: the Commands page, in the menu at the top, lists everything that works here.',
    );

    const help = session.run('docker --help');
    expect(help.exitCode).toBe(0);
    expect(help.text).toContain('Usage:  docker [OPTIONS] COMMAND');
  });

  it.each(['alpine', 'ubuntu', 'busybox', 'nginx', 'nginx:alpine', 'redis', 'postgres:17-alpine'])(
    'names commands that work inside a container of %s',
    (image) => {
      const session = new LineSession();
      session.run(`docker run -it --name box ${image} sh`);
      expect(session.machine.sessions).toHaveLength(2);
      expect(hintAfter(session, 'which ls')).toBe(
        'hint: simple commands such as ls, env and hostname work here.',
      );

      for (const command of ['ls', 'env', 'hostname']) {
        const result = session.run(command);
        expect({ command, exitCode: result.exitCode }).toEqual({ command, exitCode: 0 });
        expect(result.text).not.toContain('does not support');
      }
    },
  );
});
