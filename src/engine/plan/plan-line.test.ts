import { asTerminalShowsIt, readBashSession, readRecordedBlocks } from '../../../tests/real-output';
import type { RecordedShellStep } from '../../../tests/real-output';
import { LineSession } from '../testing/line-session';

const SHELLS = '05-shells.md';
const COLUMNS = 160;
/** The first host session ran at 21:21 UTC on 27 December 2026. */
const FIRST_SESSION_MS = Date.UTC(2026, 11, 27, 21, 21, 30);
/** The second one printed this time with "date". */
const SECOND_SESSION_MS = Date.UTC(2026, 11, 27, 21, 22, 3);

/** The recorded host sessions, in the order of the file. */
function hostSessions(): RecordedShellStep[][] {
  return readRecordedBlocks(SHELLS)
    .filter((block) => block.lines.some((line) => line.startsWith('student@hull:')))
    .map(readBashSession);
}

function sessionSteps(index: number): RecordedShellStep[] {
  const steps = hostSessions()[index];
  if (steps === undefined) {
    throw new Error(`No recorded host session ${String(index)}.`);
  }
  return steps;
}

function stepsBefore(steps: readonly RecordedShellStep[], command: string): RecordedShellStep[] {
  const end = steps.findIndex((step) => step.command === command);
  if (end === -1) {
    throw new Error(`No recorded step "${command}".`);
  }
  return steps.slice(0, end);
}

/**
 * Plays recorded steps in order. Steps the simulator does not have must say so; every
 * other step must print what bash printed and end with its exit code.
 */
function replay(
  session: LineSession,
  steps: readonly RecordedShellStep[],
  notSimulated: ReadonlySet<string> = new Set(),
): void {
  for (const step of steps) {
    const result = session.run(step.command);
    if (notSimulated.has(step.command)) {
      expect({ command: step.command, text: result.text }).toEqual({
        command: step.command,
        text: expect.stringContaining('does not support') as string,
      });
      continue;
    }
    expect({
      command: step.command,
      output: asTerminalShowsIt(result.text),
      exitCode: result.exitCode,
    }).toEqual({ command: step.command, output: step.output, exitCode: step.exitCode });
  }
}

describe('planLine in the recorded host sessions', () => {
  it('plays the first session: files and folders', () => {
    const session = new LineSession({ nowMs: FIRST_SESSION_MS, terminalColumns: COLUMNS });
    // The last line is "exit", which closes a real bash. See commands/host/exit.test.ts.
    replay(session, stepsBefore(sessionSteps(0), 'exit'));
  });

  it('plays the second session: variables, errors, lists and redirections', () => {
    const session = new LineSession({ nowMs: SECOND_SESSION_MS, terminalColumns: COLUMNS });
    session.run('mkdir notes');
    // bash saved the first session's lines to ~/.bash_history and read them back.
    session.typedLines.splice(0, Infinity, ...sessionSteps(0).map((step) => step.command));
    const notSimulated = new Set([
      'cat < nope.txt',
      'ls 1>&2',
      'echo ${HOME:-x}',
      'cat < empty.txt',
      'sleep 1 &',
      'echo `whoami`',
      '(echo sub)',
    ]);
    for (const step of stepsBefore(sessionSteps(1), 'exit')) {
      // "date -u" ran a second after "date".
      if (step.command === 'date -u') {
        session.wait(1000);
      }
      replay(session, [step], notSimulated);
    }
  });

  it('plays the text filters of the third session', () => {
    const session = new LineSession({ nowMs: SECOND_SESSION_MS, terminalColumns: COLUMNS });
    replay(session, stepsBefore(sessionSteps(2), 'curl localhost:8080'));
  });

  it('plays the last session up to "unset"', () => {
    const session = new LineSession({ nowMs: SECOND_SESSION_MS, terminalColumns: COLUMNS });
    replay(session, stepsBefore(sessionSteps(4), 'unset COLOR'));
  });
});

describe('planLine', () => {
  it('keeps a variable set without export away from programs', () => {
    const session = new LineSession();
    session.run('NAME=web');
    expect(session.run('echo $NAME').text).toBe('web\n');
    expect(session.run('env').text).not.toMatch(/^NAME=/m);
    expect(session.run('NAME=web echo hi').text).toContain('does not support');
  });

  it('runs a docker command with $(...) and joins its steps', () => {
    const session = new LineSession();
    session.run('docker pull alpine');
    session.run('docker create --name one alpine');
    const [id = ''] = Object.keys(session.machine.containers);
    const removal = session.run('docker rm $(docker ps -aq)');
    // "docker rm" prints each name as it was typed: here the short ID from "docker ps -q".
    expect(removal.lines).toEqual([id.slice(0, 12)]);
    expect(Object.keys(session.machine.containers)).toEqual([]);
  });

  it('prints the left side of a pipe only on stderr', () => {
    const session = new LineSession();
    const result = session.run('ls nope | wc -l');
    expect(result.text).toBe("ls: cannot access 'nope': No such file or directory\n0\n");
    expect(result.exitCode).toBe(0);
  });

  it('writes into a file and appends to it', () => {
    const session = new LineSession();
    session.run('echo one > out.txt');
    session.run('echo two >> out.txt');
    expect(session.run('cat out.txt').text).toBe('one\ntwo\n');
    expect(session.run('ls nope > out.txt 2>&1').exitCode).toBe(2);
    expect(session.run('cat out.txt').text).toBe(
      "ls: cannot access 'nope': No such file or directory\n",
    );
    expect(session.run('echo x > /etc/x').text).toContain('does not support');
  });

  it('refuses to write where bash cannot open the file, as recorded', () => {
    const [block] = readRecordedBlocks(SHELLS).filter(
      ({ command }) => command === 'bash --norc -i',
    );
    const session = new LineSession();
    session.run('mkdir notes');
    session.run('echo hi > list.txt');
    const played = (block?.lines ?? [])
      .filter((line) => line.startsWith('bash-5.2$ '))
      .flatMap((line) => [
        line,
        ...session.run(line.replace('bash-5.2$ ', '')).text.trimEnd().split('\n'),
      ]);
    expect(played.length).toBeGreaterThan(8);
    expect(played).toEqual(block?.lines);
    // The command did not run, and nothing was made.
    expect(session.run('docker pull alpine > nofolder/a').exitCode).toBe(1);
    expect(session.run('ls').text.trim().split(/\s+/)).toEqual(['list.txt', 'notes']);
    expect(Object.keys(session.machine.images)).toEqual([]);
  });

  it('says what it cannot do after a command that keeps running', () => {
    const session = new LineSession();
    session.run('docker pull nginx:alpine');
    const result = session.run('docker run nginx:alpine; echo after');
    expect(result.text).toContain('does not support');
    expect(Object.keys(session.machine.containers)).toEqual([]);
  });

  it('keeps an attached container as the last thing on the line', () => {
    const session = new LineSession();
    session.run('docker pull nginx:alpine');
    const result = session.run('docker run --name web nginx:alpine');
    expect(result.plan.attachment).toEqual({
      kind: 'foreground-container',
      containerIds: [Object.keys(session.machine.containers)[0]],
      ignoredInterrupts: 0,
      waitingShell: null,
      shownUntilMs: null,
    });
  });

  it('remembers the exit code for the next line', () => {
    const session = new LineSession();
    session.run('false');
    expect(session.run('echo $?').text).toBe('1\n');
    expect(session.run('echo $?').text).toBe('0\n');
    expect(session.run('').exitCode).toBe(0);
  });

  it('says a line that goes on is not simulated', () => {
    expect(new LineSession().run('echo "open').text).toContain('does not support');
  });
});

describe('planLine in the shell of a container', () => {
  it('runs BusyBox sh in alpine until exit, which stops and removes the container', () => {
    const session = new LineSession();
    session.run('docker pull alpine');
    session.run('docker run -it --rm alpine');
    expect(session.machine.sessions).toHaveLength(2);
    expect(session.run('nosuchcmd').text).toBe('sh: nosuchcmd: not found\n');
    expect(session.run('echo $?').text).toBe('127\n');
    expect(session.run('cd nope').text).toBe(
      "sh: cd: can't cd to nope: No such file or directory\n",
    );
    expect(session.run('echo hi | wc -l').exitCode).toBe(0);
    const exit = session.run('exit 3');
    expect({ text: exit.text, exitCode: exit.exitCode }).toEqual({ text: '', exitCode: 3 });
    expect(session.machine.sessions).toHaveLength(1);
    expect(session.machine.containers).toEqual({});
    expect(session.run('echo $?').text).toBe('3\n');
  });

  it('runs bash in ubuntu, which says exit as it leaves', () => {
    const session = new LineSession();
    session.run('docker pull ubuntu');
    session.run('docker run -it --name ubox ubuntu bash');
    expect(session.run('ping localhost').text).toBe('bash: ping: command not found\n');
    expect(session.run('cd /nope').text).toBe('bash: cd: /nope: No such file or directory\n');
    const exit = session.run('exit');
    expect({ text: exit.text, exitCode: exit.exitCode }).toEqual({ text: 'exit\n', exitCode: 1 });
    expect(Object.values(session.machine.containers)[0]?.status).toBe('exited');
  });
});
