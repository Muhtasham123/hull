import { createMachine } from '../state/create-machine';
import { TEST_NOW_MS } from '../testing/machine-with';
import type { Attachment } from '../types/plan';
import { createLine, PlanBuilder } from './plan-builder';

describe('PlanBuilder', () => {
  it('shows each step the machine as it will be by then', () => {
    const machine = createMachine('test', TEST_NOW_MS);
    const builder = new PlanBuilder(machine);
    builder.addStep({
      title: 'Create the volume',
      events: [
        { type: 'volume.created', volume: { name: 'data', createdAtMs: 0, files: {}, labels: {} } },
      ],
    });

    expect(builder.machine.volumes['data']?.name).toBe('data');
    expect(machine.volumes).toEqual({});
  });

  it('fills in the defaults of a step', () => {
    const builder = new PlanBuilder(createMachine('test', TEST_NOW_MS));
    builder.addStep({ title: 'Nothing happens' });

    expect(builder.succeed()).toEqual({
      steps: [
        {
          title: 'Nothing happens',
          narration: null,
          events: [],
          output: [],
          durationMs: 0,
          attachment: null,
        },
      ],
      exitCode: 0,
      attachment: null,
    });
  });

  it('keeps an attachment when the command goes on running', () => {
    const builder = new PlanBuilder(createMachine('test', TEST_NOW_MS));
    const attachment: Attachment = {
      kind: 'question',
      wordsWhenYes: ['docker', 'image', 'prune', '-f'],
    };

    expect(builder.succeed(attachment).attachment).toEqual(attachment);
  });

  it('prints each line of an error on stderr, with the hint last', () => {
    const builder = new PlanBuilder(createMachine('test', TEST_NOW_MS));
    const plan = builder.fail('first line\nsecond line', 125, 'try another name.');

    expect(plan.exitCode).toBe(125);
    expect(plan.steps[0]?.narration).toBe('try another name.');
    expect(plan.steps[0]?.output).toEqual([
      { stream: 'stderr', text: 'first line', tone: 'error', replaceKey: null, hasNewline: true },
      { stream: 'stderr', text: 'second line', tone: 'error', replaceKey: null, hasNewline: true },
      {
        stream: 'stderr',
        text: 'hint: try another name.',
        tone: 'hint',
        replaceKey: null,
        hasNewline: true,
      },
    ]);
  });

  it('fails without a hint', () => {
    const plan = new PlanBuilder(createMachine('test', TEST_NOW_MS)).fail('broken', 1);

    expect(plan.steps[0]?.output.map((line) => line.text)).toEqual(['broken']);
    expect(plan.steps[0]?.narration).toBe('The command stopped with an error. The shell says why.');
  });
});

describe('createLine', () => {
  it('makes a normal stdout line by default', () => {
    expect(createLine('hello')).toEqual({
      stream: 'stdout',
      text: 'hello',
      tone: 'normal',
      replaceKey: null,
      hasNewline: true,
    });
  });
});
