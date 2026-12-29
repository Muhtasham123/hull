import { LineSession } from '../testing/line-session';
import { findRecordedBlock, readRecordedBlocks } from '../../../tests/real-output';
import type { CommandPlan, Question } from '../types/plan';
import { planAnswer } from './plan-answer';
import { planInterrupt } from './plan-interrupt';

const FLAGS = '06-help-and-flags.md';

function questionOf(plan: CommandPlan): Question {
  if (plan.attachment?.kind !== 'question') {
    throw new Error('The command asked no question.');
  }
  return plan.attachment;
}

/** Types the answer and plays what follows. Returns what is printed after the question. */
function answer(session: LineSession, plan: CommandPlan, text: string): string[] {
  const after = planAnswer(questionOf(plan), text, session.machine, session.nowMs);
  session.playPlan(after);
  expect(after.exitCode).toBe(0);
  return after.steps.flatMap((step) => step.output.map((line) => line.text));
}

describe('the question of prune', () => {
  it.each([
    'docker image prune',
    'docker image prune -a',
    'docker container prune',
    'docker system prune',
    'docker system prune -a',
    'docker system prune --volumes',
    'docker system prune -a --volumes',
  ])('asks as recorded for %s, and waits', (command) => {
    const run = new LineSession().run(command);
    const recorded = findRecordedBlock(FLAGS, command).lines;

    expect(run.lines.slice(0, -1)).toEqual(recorded.slice(0, -1));
    expect(`${run.lines.at(-1) ?? ''}n`).toBe(recorded.at(-1));
    expect(questionOf(run.plan).kind).toBe('question');
  });

  it.each(['docker image prune', 'docker container prune'])(
    'prints the recorded end of %s after y',
    (command) => {
      const recorded = readRecordedBlocks(FLAGS).find(
        (block) => block.command === command && block.lines.some((line) => line.endsWith('] y')),
      );
      const session = new LineSession();

      expect(answer(session, session.run(command).plan, 'y')).toEqual(recorded?.lines.slice(2));
    },
  );

  it.each(['y', 'Y'])('removes the stopped containers after %s', (text) => {
    const session = new LineSession();
    session.run('docker create --name old1 alpine');
    const [id = ''] = Object.keys(session.machine.containers);

    const printed = answer(session, session.run('docker container prune').plan, text);

    expect(printed).toEqual(['Deleted Containers:', id, '', 'Total reclaimed space: 4.096kB']);
    expect(session.machine.containers).toEqual({});
  });

  it.each(['n', '', 'yes', 'no'])('removes nothing and prints nothing after "%s"', (text) => {
    const session = new LineSession();
    session.run('docker create --name old1 alpine');

    expect(answer(session, session.run('docker container prune').plan, text)).toEqual([]);
    expect(Object.keys(session.machine.containers)).toHaveLength(1);
  });

  it('keeps the options for after the yes', () => {
    const run = new LineSession().run('docker system prune -a --volumes');

    expect(questionOf(run.plan).wordsWhenYes).toEqual([
      'docker',
      'system',
      'prune',
      '--force',
      '--all',
      '--volumes',
    ]);
  });

  it('ends with 0 after Ctrl+C and removes nothing', () => {
    const session = new LineSession();
    session.run('docker create --name old1 alpine');
    const { plan } = session.run('docker container prune');

    const after = planInterrupt(questionOf(plan), session.machine, session.nowMs);

    expect(after).toEqual({ steps: [], exitCode: 0, attachment: null });
  });

  it('takes the answer from a pipe, with the result on the same line', () => {
    const session = new LineSession();

    expect(session.run('echo y | docker container prune')).toMatchObject({
      lines: [
        'WARNING! This will remove all stopped containers.',
        'Are you sure you want to continue? [y/N] Total reclaimed space: 0B',
      ],
      exitCode: 0,
    });
    session.run('docker create --name old1 alpine');
    session.run('echo n | docker container prune');
    expect(Object.keys(session.machine.containers)).toHaveLength(1);
  });

  it('says that it is not simulated before it asks', () => {
    const session = new LineSession();

    expect(session.run('docker container prune | cat').lines[0]).toContain('does not support');
  });
});
