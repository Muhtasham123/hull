import { readRecordedBlocks } from '../../../../tests/real-output';
import { LineSession } from '../../testing/line-session';
import { rememberLines } from './history';

const SHELLS = '05-shells.md';
const PROMPT = 'student@hull:~$ ';

/** The recorded blocks that ran bash -i as student, in the order of the file. */
function historyBlocks() {
  return readRecordedBlocks(SHELLS).filter((block) => block.command.includes('hull-hist-capture'));
}

/** Each typed line of the third block, with what it printed and the exit code "echo $?" showed. */
function recordedErrors(): { line: string; output: string[]; exitCode: number }[] {
  const lines = historyBlocks()[2]?.lines ?? [];
  const steps: { line: string; output: string[] }[] = [];
  for (const line of lines) {
    if (line.startsWith(PROMPT)) {
      steps.push({ line: line.slice(PROMPT.length), output: [] });
    } else {
      steps.at(-1)?.output.push(line);
    }
  }
  const errors = [];
  for (const [index, step] of steps.entries()) {
    const next = steps[index + 1];
    if (step.line.startsWith('history') && next?.line === 'echo $?') {
      errors.push({ ...step, exitCode: Number(next.output[0]) });
    }
  }
  return errors;
}

describe('history on the host', () => {
  it('numbers the typed lines and leaves out repeats and lines that start with a space', () => {
    const recorded = historyBlocks()[1]?.lines ?? [];
    const session = new LineSession();
    for (const line of ['pwd', 'pwd', ' echo hidden', 'ls']) {
      session.run(line);
    }
    expect(session.run('history').lines).toEqual(recorded.slice(3, 6));
    expect(session.run('history 2').lines).toEqual(recorded.slice(6, 8));
  });

  it('prints the errors of bash, with their exit codes', () => {
    const errors = recordedErrors();
    expect(errors).toHaveLength(5);
    for (const error of errors) {
      const run = new LineSession().run(error.line);
      expect(run.lines, error.line).toEqual(error.output);
      expect(run.exitCode, error.line).toBe(error.exitCode);
    }
  });

  it('remembers what the workspace passes in, and goes into a pipe', () => {
    const session = new LineSession();
    session.typedLines.push('docker ps', 'docker ps', 'ls');
    expect(session.run('history | tail -n 2').lines).toEqual([
      '    2  ls',
      '    3  history | tail -n 2',
    ]);
  });

  it('keeps the last 1000 lines, with their numbers', () => {
    const typed = Array.from({ length: 1003 }, (_, index) => `echo ${String(index + 1)}`);
    const session = new LineSession();
    session.typedLines.push(...typed);
    const listed = session.run('history').lines;
    expect(listed).toHaveLength(1000);
    expect(listed[0]).toBe('    5  echo 5');
    expect(listed.at(-1)).toBe(' 1004  history');
  });

  it('says so for the options that change the list', () => {
    const session = new LineSession();
    for (const line of ['history -c', 'history -d 1', 'history -w', 'history --help']) {
      const run = session.run(line);
      expect(run.text, line).toMatch(/^This simulator does not support `history/);
      expect(run.exitCode, line).toBe(1);
    }
  });
});

describe('rememberLines', () => {
  it('drops empty lines, repeats of the line before and lines that start with a space', () => {
    expect(rememberLines(['ls', '', 'ls', ' secret', 'pwd', 'ls'])).toEqual(['ls', 'pwd', 'ls']);
  });
});
