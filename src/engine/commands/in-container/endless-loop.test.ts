import { findRecordedBlock } from '../../../../tests/real-output';
import { LineSession } from '../../testing/line-session';
import type { Container } from '../../types/machine';

const RECORDING = '21-starts-loops-and-ports.md';
const LOOP = 'while true; do echo tick; sleep 1; done';

function sessionWith(...lines: string[]): LineSession {
  const session = new LineSession();
  session.run('docker pull alpine');
  session.run('docker pull ubuntu');
  for (const line of lines) {
    expect(session.run(line).exitCode, line).toBe(0);
  }
  return session;
}

function onlyContainer(session: LineSession): Container {
  const [container] = Object.values(session.machine.containers);
  if (container === undefined) {
    throw new Error('There is no container.');
  }
  return container;
}

describe('an endless loop as the main process', () => {
  it.each([LOOP, 'while :; do echo tick; sleep 1; done'])(
    'writes a line every round: %s',
    (loop) => {
      const session = sessionWith(`docker run -d --name ticker alpine sh -c "${loop}"`);
      session.wait(5500);
      const all = session.run('docker logs ticker').lines;
      expect(all.length).toBeGreaterThanOrEqual(5);
      expect(new Set(all)).toEqual(new Set(['tick']));
      expect(session.run('docker logs --tail 2 ticker').lines).toEqual(
        findRecordedBlock(RECORDING, 'docker logs --tail 2 ticker').lines,
      );
      expect(session.run('docker ps').text).toContain(`"sh -c 'while ${loop.slice(6, 10)}`);
    },
  );

  it('shows the shell and the sleep it waits for', () => {
    for (const image of ['alpine', 'ubuntu']) {
      const session = sessionWith(`docker run -d --name ticker ${image} sh -c "${LOOP}"`);
      session.wait(3500);
      // The ps of the recording computer has fewer columns. The command is the last one.
      const recorded = findRecordedBlock(RECORDING, 'docker top ticker').lines.slice(1);
      const shown = session.run('docker top ticker').lines.slice(1);
      expect(shown).toHaveLength(recorded.length);
      for (const [index, line] of recorded.entries()) {
        const command = line.split(/\s+/).slice(3).join(' ');
        expect(shown[index]?.endsWith(` ${command}`), command).toBe(true);
      }
    }
  });

  it('can be followed, and Ctrl+C ends only the following', () => {
    const session = sessionWith(`docker run -d --name ticker alpine sh -c "${LOOP}"`);
    session.wait(2500);
    const shown = session.runUntil('docker logs -f --tail 2 ticker', 'tick');
    expect(shown).toEqual(['tick', 'tick']);
    const attachment = session.attachment;
    expect(attachment?.kind).toBe('following-logs');
    if (attachment === null) {
      return;
    }
    const next = session.waitAttached(attachment, 3000);
    expect(next?.steps.flatMap((step) => step.output.map(({ text }) => text))).toEqual([
      'tick',
      'tick',
      'tick',
    ]);
    expect(session.pressControlC()).toMatchObject({ exitCode: 0, goesOn: false });
    expect(onlyContainer(session).status).toBe('running');
  });

  it('stops only when Docker kills it, and keeps its log', () => {
    const session = sessionWith(`docker run -d --name ticker alpine sh -c "${LOOP}"`);
    session.wait(2500);
    session.run('docker stop ticker');
    expect(onlyContainer(session)).toMatchObject({ status: 'exited', exitCode: 137 });
    const count = session.run('docker logs ticker').lines.length;
    session.wait(60_000);
    expect(session.run('docker logs ticker').lines).toHaveLength(count);
    session.run('docker start ticker');
    session.wait(2500);
    expect(session.run('docker logs ticker').lines.length).toBeGreaterThan(count);
  });

  it('prints its lines in the foreground until Ctrl+C ends the container with 130', () => {
    const session = sessionWith();
    const line = `docker run --name fg alpine sh -c "${LOOP}"`;
    expect(session.runUntil(line, 'tick')).toEqual(['tick']);
    const attachment = session.attachment;
    if (attachment === null) {
      throw new Error('The loop does not hold the terminal.');
    }
    const next = session.waitAttached(attachment, 2000);
    expect(next?.attachment).not.toBeNull();
    expect(next?.steps.flatMap((step) => step.output.map(({ text }) => text))).toEqual([
      'tick',
      'tick',
    ]);
    expect(session.pressControlC()).toMatchObject({ exitCode: 130, goesOn: false });
    expect(onlyContainer(session)).toMatchObject({ status: 'exited', exitCode: 130 });
  });

  it('writes nothing while it is paused, and goes on afterwards', () => {
    const session = sessionWith(`docker run -d --name ticker alpine sh -c "${LOOP}"`);
    session.wait(2500);
    session.run('docker pause ticker');
    const count = onlyContainer(session).logs.length;
    session.wait(60_000);
    expect(onlyContainer(session).logs).toHaveLength(count);
    session.run('docker unpause ticker');
    session.wait(1500);
    expect(onlyContainer(session).logs.length).toBeLessThanOrEqual(count + 2);
    expect(onlyContainer(session).logs.length).toBeGreaterThan(count);
  });

  it('stays small and quick after a day', () => {
    const session = sessionWith(`docker run -d --name ticker alpine sh -c "${LOOP}"`);
    session.wait(24 * 3_600_000);
    const { logs, programs, nextRoundAtMs } = onlyContainer(session);
    expect(logs.length).toBeLessThanOrEqual(1000);
    expect(programs.started.length).toBeLessThanOrEqual(1);
    expect(nextRoundAtMs).toBeGreaterThan(session.nowMs);
    expect(logs.at(-1)?.atMs).toBeGreaterThan(session.nowMs - 1001);
  });

  it('runs every command of the round, each at its own moment', () => {
    const session = sessionWith(
      'docker run -d --name two alpine sh -c "while true; do echo one; sleep 2; echo two; sleep 3; done"',
    );
    session.wait(5200);
    const logs = session.run('docker logs -t two').lines.map((line) => line.split(' '));
    expect(logs.map(([, text]) => text)).toEqual(['one', 'two', 'one']);
    const [first = 0, second = 0, third = 0] = logs.map(([time]) => Date.parse(time ?? ''));
    expect([second - first, third - second]).toEqual([2000, 3000]);
  });
});

describe('any other use of the shell language', () => {
  const IN_CONTAINER = [
    'for name in a b; do echo $name; done',
    'until false; do echo tick; sleep 1; done',
    'while true; do echo tick; done',
    'while true; do echo tick; sleep 1; break; done',
    'while true; do echo tick; sleep 1; done; echo end',
    'echo start; while true; do echo tick; sleep 1; done',
    'while true; do cd /tmp; sleep 1; done',
    'while true; do echo tick | wc -c; sleep 1; done',
    'while true; do if true; then echo tick; fi; sleep 1; done',
    'while sleep 1; do echo tick; done',
    'while true; do echo $(hostname); sleep 1; done',
    'if true; then echo yes; fi',
  ];

  it.each(IN_CONTAINER)('says that it is not supported in a container: %s', (line) => {
    const session = sessionWith();
    const { text, exitCode } = session.run(`docker run -d alpine sh -c '${line}'`);
    expect(text).toMatch(/^This simulator does not support /);
    expect(exitCode).toBe(1);
    expect(session.machine.containers).toEqual({});
  });

  it('says so for a loop beside the main process', () => {
    const session = sessionWith('docker run -d --name box alpine sleep 1000');
    const { text } = session.run(`docker exec box sh -c '${LOOP}'`);
    expect(text).toMatch(/^This simulator does not support /);
  });

  it.each([LOOP, 'for file in *; do echo $file; done', 'if true; then echo yes; fi'])(
    'says so on the computer and in a shell of a container: %s',
    (line) => {
      const session = sessionWith();
      expect(session.run(line).text).toMatch(/^This simulator does not support /);
      session.run('docker run -it alpine');
      expect(session.run(line).text).toMatch(/^This simulator does not support /);
    },
  );

  it('still takes the same words as ordinary text', () => {
    const session = sessionWith();
    expect(session.run('echo while true do done').text).toBe('while true do done\n');
    expect(session.run('docker run --rm alpine echo for you').text).toBe('for you\n');
  });
});
