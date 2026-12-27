import { findBashStep } from '../../../../tests/real-output';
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
  machine: Machine = createMachine(TEST_SEED, SESSION_MS);

  run(line: string): { output: string; exitCode: number } {
    const [name, ...words] = line.split(' ');
    const command = COMMANDS.find((candidate) => candidate.name === name);
    if (command === undefined) {
      throw new Error(`No command ${name ?? ''} in this test`);
    }
    const context = hostCommandContext(this.machine, { nowMs: SESSION_MS });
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
          modifiedAtMs: SESSION_MS,
        },
      },
    ]);
  }
}

function expectRecorded(shell: HostShell, line: string): void {
  const recorded = findBashStep(SHELLS, line);
  expect(shell.run(line)).toEqual({ output: recorded.output, exitCode: recorded.exitCode });
}

describe('the first recorded host session', () => {
  it('prints what bash and GNU printed, line by line', () => {
    const shell = new HostShell();
    for (const line of ['ls', 'pwd', 'echo hello world', 'echo -n no newline', 'mkdir notes']) {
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
