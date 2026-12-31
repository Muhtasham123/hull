import { readRecordedBlocks } from '../../../../tests/real-output';
import { HOST_KERNEL } from '../../behaviours/host-kernel';
import { LineSession } from '../../testing/line-session';

const RECORDED_RELEASE = '6.18.58.1-microsoft-standard-WSL2';
/** A container without "--hostname" is named after its ID, which differs every time. */
const RANDOM_NAME = /\b[0-9a-f]{12}\b/g;

const RECORDINGS = readRecordedBlocks('20-uname.md').filter(({ exitCode }) => exitCode === 0);

describe('uname', () => {
  it('has recordings of four kinds of image to compare with', () => {
    expect(RECORDINGS).toHaveLength(36);
  });

  it.each(RECORDINGS)('prints what was recorded: $command', ({ command, lines }) => {
    const session = new LineSession();
    const image = /(\S+) uname/.exec(command)?.[1] ?? '';
    session.run(`docker pull ${image}`);
    const run = session.run(command);

    expect(run.exitCode).toBe(0);
    expect(run.lines.map((line) => line.replace(RANDOM_NAME, 'name'))).toEqual(
      lines.map((line) =>
        line.replace(RECORDED_RELEASE, HOST_KERNEL.release).replace(RANDOM_NAME, 'name'),
      ),
    );
  });

  it('says the same about the kernel on the computer, in a container and in docker info', () => {
    const session = new LineSession();
    const onTheComputer = session.run('uname -r').lines;
    session.run('docker pull alpine');

    expect(session.run('docker run alpine uname -r').lines).toEqual(onTheComputer);
    expect(session.run('docker info').lines).toContain(` Kernel Version: ${onTheComputer.join()}`);
  });

  it('names the computer it runs on', () => {
    expect(new LineSession().run('uname -a').lines).toEqual([
      `Linux hull ${HOST_KERNEL.release} ${HOST_KERNEL.version} x86_64 x86_64 x86_64 GNU/Linux`,
    ]);
  });

  it.each(['uname -x', 'uname --all', 'uname -p', 'uname hello'])(
    'says that it does not know %s',
    (line) => {
      expect(new LineSession().run(line).text).toContain('does not support');
    },
  );
});
