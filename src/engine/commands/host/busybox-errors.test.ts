import { LineSession } from '../../testing/line-session';

/*
 * The small Linux tools of Alpine word their errors in their own way. The texts are from
 * docs/real-output/05-shells.md and 13-inside-containers.md.
 */

function runInAlpine(...lines: string[]) {
  const session = new LineSession();
  session.run('docker pull alpine');
  session.run('docker run -it --rm alpine');
  const results = lines.map((line) => session.run(line));
  return results.at(-1);
}

describe('the errors of file commands in a container with BusyBox', () => {
  it.each([
    ['ls /nope', 'ls: /nope: No such file or directory\n'],
    ['cat nope', "cat: can't open 'nope': No such file or directory\n"],
    ['rm nope', "rm: can't remove 'nope': No such file or directory\n"],
    ['mkdir /a/b', "mkdir: can't create directory '/a/b': No such file or directory\n"],
    ['mkdir /etc', "mkdir: can't create directory '/etc': File exists\n"],
  ])('%s', (line, text) => {
    expect(runInAlpine(line)).toMatchObject({ text, exitCode: 1 });
  });

  it('rm of a directory', () => {
    expect(runInAlpine('mkdir /data', 'rm /data')?.text).toBe("rm: '/data' is a directory\n");
  });

  it('says that cat of a directory is not simulated, because it was not recorded', () => {
    expect(runInAlpine('cat /etc')?.text).toContain('does not support');
  });

  it('keeps the other wording where the tools are the GNU ones', () => {
    const session = new LineSession();
    session.run('docker pull ubuntu');
    expect(session.run('docker run ubuntu ls /nope')).toMatchObject({
      text: "ls: cannot access '/nope': No such file or directory\n",
      exitCode: 2,
    });
  });
});
