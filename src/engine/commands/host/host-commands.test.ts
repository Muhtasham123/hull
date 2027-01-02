import { findBashStep, findBashSteps } from '../../../../tests/real-output';
import { applyEvents } from '../../state/apply-event';
import { createMachine } from '../../state/create-machine';
import { hostCommandContext, runShellCommand } from '../../testing/shell-context';
import { TEST_SEED } from '../../testing/machine-with';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { Machine } from '../../types/machine';
import { joinLines } from '../shell-output';
import { grepCommand } from '../text-filters/grep';
import { headCommand } from '../text-filters/head';
import { sortCommand } from '../text-filters/sort';
import { tailCommand } from '../text-filters/tail';
import { uniqCommand } from '../text-filters/uniq';
import { wcCommand } from '../text-filters/wc';
import { xargsCommand } from '../text-filters/xargs';
import { clearCommand } from './clear';
import { dateCommand } from './date';
import { echoCommand } from './echo';
import { envCommand, printenvCommand } from './env';
import { exportCommand } from './export';
import { formatBashHelp } from './bash-help';
import { helpCommand } from './help';
import { hostnameCommand } from './hostname';
import { whoamiCommand } from './whoami';

const SHELLS = '05-shells.md';
const NOW_MS = Date.UTC(2026, 11, 27, 21, 22, 3);

function freshMachine(): Machine {
  return createMachine(TEST_SEED, NOW_MS);
}

/** Runs a command and returns everything it printed, as the terminal showed it. */
function printed(command: ShellCommand, words: readonly string[], context: ShellCommandContext) {
  const plan = command.plan(words, context);
  return { output: joinLines(plan.steps.flatMap((step) => step.output)), exitCode: plan.exitCode };
}

function recorded(line: string) {
  const step = findBashStep(SHELLS, line);
  return { output: step.output, exitCode: step.exitCode };
}

describe('host commands that print facts about the computer', () => {
  const context = hostCommandContext(freshMachine(), { nowMs: NOW_MS });

  it.each([
    [whoamiCommand, 'whoami'],
    [hostnameCommand, 'hostname'],
    [dateCommand, 'date'],
    [envCommand, 'env'],
    [exportCommand, 'export'],
  ])('prints %#: the recorded %s', (command, line) => {
    const machine =
      line === 'export'
        ? applyEvents(freshMachine(), [
            { type: 'session.variable-set', name: 'COLOR', value: 'red' },
          ])
        : freshMachine();
    expect(printed(command, [], { ...context, machine, env: machine.sessions[0].env })).toEqual(
      recorded(line),
    );
  });

  it('prints "date -u" in the same form, one second later', () => {
    expect(printed(dateCommand, ['-u'], { ...context, nowMs: NOW_MS + 1000 })).toEqual(
      recorded('date -u'),
    );
  });

  it('lists exported variables in the order bash gave them to env', () => {
    const steps = findBashSteps(SHELLS, 'env');
    const assignments: [string, string][] = [
      ['COLOR', 'red'],
      ['A', '1'],
      ['B', '2'],
    ];
    let machine = freshMachine();
    machine = applyEvents(
      machine,
      assignments
        .slice(0, 1)
        .map(([name, value]) => ({ type: 'session.variable-set', name, value })),
    );
    expect(printed(envCommand, [], { ...context, env: machine.sessions[0].env }).output).toBe(
      steps[1]?.output,
    );
    machine = applyEvents(
      machine,
      assignments.slice(1).map(([name, value]) => ({ type: 'session.variable-set', name, value })),
    );
    expect(printed(envCommand, [], { ...context, env: machine.sessions[0].env }).output).toBe(
      steps[2]?.output,
    );
  });

  it('prints the values of variables, and ends with 1 when one of them is not set', () => {
    const env = { COLOR: 'red', SIZE: 'large' };
    const listed = printed(printenvCommand, [], { ...context, env });

    expect(listed.output).toBe('COLOR=red\nSIZE=large\n_=/usr/bin/printenv\n');
    expect(printed(printenvCommand, ['SIZE', 'NOPE', 'COLOR'], { ...context, env })).toEqual({
      output: 'large\nred\n',
      exitCode: 1,
    });
  });

  it("prints bash's help as recorded in a terminal 160 columns wide", () => {
    expect(printed(helpCommand, [], context)).toEqual(recorded('help'));
  });

  it("fits bash's help in an 80 column terminal by bash's own rule", () => {
    const rows = formatBashHelp(80);
    expect(rows[0]).toBe(` job_spec [&]${' '.repeat(27)} history [-c] [-d offset] [n] or hist>`);
    expect(rows.every((row) => row.length <= 79)).toBe(true);
  });

  it('prints the escape codes that clear the screen', () => {
    expect(runShellCommand(clearCommand, [], context).stdout).toBe('\u001b[H\u001b[2J\u001b[3J');
  });
});

describe('text filters fed by a pipe', () => {
  const context = hostCommandContext(freshMachine(), { nowMs: NOW_MS, isTerminal: false });

  it.each([
    [
      grepCommand,
      ['-i', 'apple'],
      'apple\nbanana\nApple\ncherry\n',
      "printf 'apple\\nbanana\\nApple\\ncherry\\n' | grep -i apple",
    ],
    [grepCommand, ['-v', 'apple'], 'apple\nbanana\n', "printf 'apple\\nbanana\\n' | grep -v apple"],
    [grepCommand, ['-c', 'a'], 'apple\nbanana\n', "printf 'apple\\nbanana\\n' | grep -c a"],
    [grepCommand, ['nothing'], 'apple\n', "printf 'apple\\n' | grep nothing"],
    [headCommand, ['-n', '2'], '1\n2\n3\n4\n', "printf '1\\n2\\n3\\n4\\n' | head -n 2"],
    [headCommand, ['-2'], '1\n2\n3\n4\n', "printf '1\\n2\\n3\\n4\\n' | head -2"],
    [tailCommand, ['-n', '2'], '1\n2\n3\n4\n', "printf '1\\n2\\n3\\n4\\n' | tail -n 2"],
    [wcCommand, ['-l'], '1\n2\n3\n', "printf '1\\n2\\n3\\n' | wc -l"],
    [sortCommand, [], 'b\na\nc\na\n', "printf 'b\\na\\nc\\na\\n' | sort"],
    [uniqCommand, [], 'a\na\nb\na\n', "printf 'a\\na\\nb\\na\\n' | uniq"],
  ])('%#: %s', (command, words, stdin, line) => {
    expect(printed(command, words, { ...context, stdin })).toEqual(recorded(line));
  });

  it('prints the usage of grep without a pattern', () => {
    expect(printed(grepCommand, [], context)).toEqual(recorded('grep'));
  });

  it('runs a command with the words read from stdin', () => {
    const withEcho: ShellCommandContext = {
      ...context,
      planWords: (words, stdin, machine) =>
        echoCommand.plan(words.slice(1), { ...context, stdin, machine }),
    };
    expect(printed(xargsCommand, ['echo'], { ...withEcho, stdin: 'a b\nc\n' })).toEqual(
      recorded("printf 'a b\\nc\\n' | xargs echo"),
    );
    expect(
      printed(xargsCommand, ['-n', '1', 'echo', 'got'], { ...withEcho, stdin: 'one\ntwo\n' }),
    ).toEqual(recorded("printf 'one\\ntwo\\n' | xargs -n 1 echo got"));
  });

  it('says it cannot read the keyboard when nothing is piped in', () => {
    const run = runShellCommand(sortCommand, [], { ...context, stdin: null });
    expect(run.stderr).toContain('does not support `sort without a file or a pipe`');
  });
});
