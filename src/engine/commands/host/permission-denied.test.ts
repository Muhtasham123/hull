import { describe, expect, it } from 'vitest';
import { readRecordedBlocks } from '../../../../tests/real-output';
import { LineSession } from '../../testing/line-session';

/*
 * What users without permission are told. Each recorded line holds many commands, and here
 * every one runs in a container of its own.
 */

const COMMAND = /^docker run --rm (?:-u (\w+) )?(alpine|node:24-slim) (sh|bash) -c '(.*)'$/;

/** These say that the simulator lacks them. "rm -r" would have to name every file. */
const NOT_SIMULATED = /^(?:cat|cp|mv|rmdir|cd|rm -r|rm \/etc\/hostname)\b/;

const blocks = readRecordedBlocks('25-run-in-a-build.md').flatMap(({ command, lines }) => {
  const [, user, image = '', shell = '', script = ''] = COMMAND.exec(command) ?? [];
  return user === undefined || !lines.join().includes('Permission denied')
    ? []
    : [{ user, image, shell, script, lines }];
});

const session = new LineSession({ terminalColumns: 160 });
session.run('docker pull alpine');
session.run('docker pull node:24-slim');

describe('commands of a user without permission', () => {
  it.each(blocks)('$shell in $image says what the real one says', (block) => {
    const { user, image, shell, script, lines } = block;
    const left = [...lines];
    for (const command of script.split('; ')) {
      if (NOT_SIMULATED.test(command)) {
        continue;
      }
      const run = session.run(`docker run --rm -u ${user} ${image} ${shell} -c '${command}'`);
      const index = left.indexOf(run.lines.join('\n'));
      expect(index, `${command}: ${run.text}`).not.toBe(-1);
      left.splice(index, 1);
      expect(run.exitCode, command).not.toBe(0);
    }
  });

  it('lists a folder itself with "ls -d"', () => {
    const script = 'mkdir /data; touch /data/x; ls -d /data';
    const run = session.run(`docker run --rm alpine sh -c '${script}'`);

    expect(run.lines).toEqual(['/data']);
  });
});
