import { asTerminalShowsIt, findBashStep } from '../../../../tests/real-output';
import { applyEvents } from '../../state/apply-event';
import { createMachine } from '../../state/create-machine';
import { assertMachineIsValid } from '../../testing/assert-machine-is-valid';
import { hostCommandContext } from '../../testing/shell-context';
import { TEST_SEED } from '../../testing/machine-with';
import type { ShellCommand } from '../../types/command';
import type { Machine } from '../../types/machine';
import { joinLines } from '../shell-output';
import { catCommand } from './cat';
import { cdCommand } from './cd';
import { cpCommand } from './cp';
import { echoCommand } from './echo';
import { lsCommand } from './ls';
import { mkdirCommand } from './mkdir';
import { mvCommand } from './mv';
import { pwdCommand } from './pwd';
import { rmCommand } from './rm';
import { touchCommand } from './touch';

const SHELLS = '05-shells.md';
/** The first host session ran at 21:21 UTC on 27 December 2026. */
const SESSION_MS = Date.UTC(2026, 11, 27, 21, 21, 30);
/** The second one made its folder t at 21:43:43, as `ls --time-style=+%s` showed. */
const SECOND_SESSION_MS = Date.UTC(2026, 11, 27, 21, 43, 43);
const COMMANDS: readonly ShellCommand[] = [
  catCommand,
  cdCommand,
  cpCommand,
  echoCommand,
  lsCommand,
  mkdirCommand,
  mvCommand,
  pwdCommand,
  rmCommand,
  touchCommand,
];

/**
 * Types simple lines into the host shell, one command each, the way the recorded
 * session did. Quotes, variables and redirection come with planLine, so the few
 * recorded lines that need them are set up by hand here.
 */
class HostShell {
  machine: Machine;

  constructor(private readonly sessionMs: number = SESSION_MS) {
    this.machine = createMachine(TEST_SEED, sessionMs);
  }

  run(line: string): { output: string; exitCode: number } {
    const [name, ...words] = line.split(' ');
    const command = COMMANDS.find((candidate) => candidate.name === name);
    if (command === undefined) {
      throw new Error(`No command ${name ?? ''} in this test`);
    }
    const context = hostCommandContext(this.machine, { nowMs: this.sessionMs });
    const plan = command.plan(words, context);
    for (const step of plan.steps) {
      this.machine = applyEvents(this.machine, step.events);
      assertMachineIsValid(this.machine);
    }
    return {
      output: joinLines(plan.steps.flatMap((step) => step.output)),
      exitCode: plan.exitCode,
    };
  }

  write(path: string, content: string): void {
    this.machine = applyEvents(this.machine, [
      {
        type: 'host.file-written',
        path,
        entry: {
          kind: 'file',
          mode: '-rw-rw-r--',
          owner: 'student',
          group: 'student',
          content,
          sizeBytes: content.length,
          modifiedAtMs: this.sessionMs,
        },
      },
    ]);
  }
}

function expectRecorded(shell: HostShell, line: string): void {
  const recorded = findBashStep(SHELLS, line);
  const result = shell.run(line);
  expect({ output: asTerminalShowsIt(result.output), exitCode: result.exitCode }).toEqual({
    output: recorded.output,
    exitCode: recorded.exitCode,
  });
}

describe('the first recorded host session', () => {
  it('prints what bash and GNU printed, line by line', () => {
    const shell = new HostShell();
    for (const line of [
      'ls',
      'ls -a',
      'pwd',
      'echo hello world',
      'echo -n no newline',
      'mkdir notes',
    ]) {
      expectRecorded(shell, line);
    }
    // "mkdir notes" was typed twice. The second time it failed.
    const secondMkdir = shell.run('mkdir notes');
    expect(secondMkdir).toEqual({
      output: "mkdir: cannot create directory 'notes': File exists\n",
      exitCode: 1,
    });
    expectRecorded(shell, 'cd notes');
    expectRecorded(shell, 'touch a.txt');
    shell.write('/home/student/notes/b.txt', 'hi\nmore\n');
    for (const line of [
      'cat b.txt',
      'cat nope.txt',
      'cat .',
      'cat a.txt b.txt',
      'ls -l',
      'ls -la',
      'ls nope',
      'ls -l b.txt',
      'cp b.txt c.txt',
      'cp nope.txt d.txt',
      'mv c.txt d.txt',
      'mv nope.txt e.txt',
      'mkdir sub',
      'cp sub sub2',
      'rm sub',
      'rm nope.txt',
      'rm -r sub',
      'rm -rf nothing',
      'rm a.txt',
      'mkdir x/y',
      'mkdir -p x/y',
      'ls -R',
      'cd nope',
      'cd b.txt',
      'cd ..',
    ]) {
      expectRecorded(shell, line);
    }
  });
});

describe('the second recorded host session', () => {
  it('lists folders made in the session and the folders of the computer', () => {
    const shell = new HostShell(SECOND_SESSION_MS);
    for (const line of [
      'mkdir t',
      'touch t/abcdef t/x t/longer-name-here t/q',
      'ls t',
      'ls /',
      'ls -l /home',
    ]) {
      expectRecorded(shell, line);
    }
  });
});

describe('places the student may not go', () => {
  // Bash and GNU refuse these with "Permission denied", which was not recorded,
  // so the simulator says it does not support them instead.
  it.each(['ls /root', 'cat /etc/shadow', 'cd /root', 'mkdir /data', 'touch /usr/x'])(
    'says "%s" is not supported',
    (line) => {
      const shell = new HostShell();
      const result = shell.run(line);
      expect(result.exitCode).toBe(1);
      expect(result.output).toContain('This simulator does not support');
    },
  );

  it('still lets the student write in /tmp', () => {
    const shell = new HostShell();
    expect(shell.run('touch /tmp/x')).toEqual({ output: '', exitCode: 0 });
    expect(shell.run('ls /tmp')).toEqual({ output: 'x\n', exitCode: 0 });
  });
});
