import { LineSession } from '../../testing/line-session';

const MESSAGE = 'hint: this is your main shell, so there is nothing to exit.';

describe('exit on the host', () => {
  it('says that there is nothing to exit, and keeps the shell open', () => {
    const session = new LineSession();
    const result = session.run('exit');

    expect({ lines: result.lines, exitCode: result.exitCode }).toEqual({
      lines: [MESSAGE],
      exitCode: 0,
    });
    expect(session.machine.sessions).toHaveLength(1);
    expect(session.run('echo still here').text).toBe('still here\n');
  });

  it('says the same when an exit code is given', () => {
    expect(new LineSession().run('exit 3').lines).toEqual([MESSAGE]);
  });

  it('uses the color of a hint, because bash does not say this', () => {
    const { plan } = new LineSession().run('exit');
    expect(plan.steps[0]?.output).toEqual([
      expect.objectContaining({ tone: 'hint', stream: 'stderr' }),
    ]);
  });

  it('still leaves the shell of a container, back to the main shell', () => {
    const session = new LineSession();
    session.run('docker run -d --name web nginx:alpine');
    session.run('docker exec -it web sh');
    expect(session.machine.sessions).toHaveLength(2);

    expect(session.run('exit').text).toBe('');
    expect(session.machine.sessions).toHaveLength(1);
    expect(session.run('exit').lines).toEqual([MESSAGE]);
  });
});
