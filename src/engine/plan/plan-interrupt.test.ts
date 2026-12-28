import { readRecordedBlocks } from '../../../tests/real-output';
import { applyEvents } from '../state/apply-event';
import { assertMachineIsValid } from '../testing/assert-machine-is-valid';
import { LineSession } from '../testing/line-session';
import type { Attachment, CommandPlan } from '../types/plan';
import { planInterrupt } from './plan-interrupt';

const CONTAINERS = '08-containers.md';
const FOREGROUND_RUN =
  'timeout -s INT 3 docker run --name fg -p 8080:80 nginx:alpine; echo "[docker run ended with $?]"';

/** Presses Ctrl+C on the attachment and plays the plan, as the store does. */
function interrupt(session: LineSession, attachment: Attachment): CommandPlan {
  const plan = planInterrupt(attachment, session.machine, session.nowMs);
  for (const step of plan.steps) {
    session.machine = applyEvents(session.machine, step.events);
    assertMachineIsValid(session.machine);
    session.nowMs += step.durationMs;
  }
  return plan;
}

function attachmentOf(plan: CommandPlan): Attachment {
  if (plan.attachment === null) {
    throw new Error('The command did not stay attached.');
  }
  return plan.attachment;
}

/**
 * The recording's nginx had two workers and the simulated host has four, and the
 * workers end in no fixed order, so lines are compared with the worker numbers and
 * times taken out.
 */
function shapeOf(line: string): string {
  return line
    .replace(/^\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d /, '')
    .replace(/\b(?!1#1\b)\d+#\d+\b/g, 'W#W')
    .replace(/(received from|worker process) \d+/, '$1 W');
}

function recordedShutdown(): string[] {
  const block = readRecordedBlocks(CONTAINERS).find(
    (candidate) => candidate.command === FOREGROUND_RUN,
  );
  if (block === undefined) {
    throw new Error('The foreground nginx recording is missing.');
  }
  const start = block.lines.findIndex((line) => line.includes('signal 2 (SIGINT)'));
  return block.lines
    .slice(start)
    .filter((line) => !line.includes('(SIGIO)') && !line.startsWith('[docker run ended'));
}

describe('planInterrupt', () => {
  it('stops a foreground nginx the way 08-containers.md recorded it', () => {
    const session = new LineSession();
    session.run('docker pull nginx:alpine');
    const run = session.run('docker run --name fg -p 8080:80 nginx:alpine');
    session.wait(3000);

    const plan = interrupt(session, attachmentOf(run.plan));

    const printed = plan.steps.flatMap((step) => step.output.map((line) => line.text));
    const recorded = recordedShutdown();
    expect(printed.map(shapeOf)[0]).toBe(shapeOf(recorded[0] ?? ''));
    expect(printed.at(-1)).toMatch(/ \[notice\] 1#1: exit$/);
    expect(new Set(printed.map(shapeOf))).toEqual(new Set(recorded.map(shapeOf)));
    expect(plan.exitCode).toBe(0);
    expect(plan.attachment).toBeNull();
    expect(session.run('docker ps -a').lines[1]).toContain('Exited (0) Less than a second ago');
  });

  it('removes a foreground container started with --rm', () => {
    const session = new LineSession();
    session.run('docker pull nginx:alpine');
    const run = session.run('docker run --rm nginx:alpine');

    interrupt(session, attachmentOf(run.plan));

    expect(session.machine.containers).toEqual({});
  });

  it('only stops following logs, and the shell reports 130', () => {
    const session = new LineSession();
    session.run('docker pull nginx:alpine');
    session.run('docker run -d --name web nginx:alpine');
    const logs = session.run('docker logs -f web');
    const before = session.machine.containers;

    const plan = interrupt(session, attachmentOf(logs.plan));

    expect(plan.exitCode).toBe(130);
    expect(plan.steps.flatMap((step) => step.output)).toEqual([]);
    expect(session.machine.containers).toEqual(before);
    expect(session.run('echo $?').lines).toEqual(['130']);
  });

  it('says Ctrl+C is not simulated for other servers, and stays attached', () => {
    const session = new LineSession();
    session.run('docker pull redis:alpine');
    const run = session.run('docker run --name cache redis:alpine');
    const attachment = attachmentOf(run.plan);
    const before = session.machine;

    const plan = interrupt(session, attachment);

    expect(plan.steps.flatMap((step) => step.output.map((line) => line.text)).join('\n')).toContain(
      'does not support',
    );
    expect(plan.attachment).toEqual(attachment);
    expect(session.machine).toEqual(before);
  });

  it('has nothing to stop when the container already ended', () => {
    const session = new LineSession();
    session.run('docker pull nginx:alpine');
    const run = session.run('docker run --name fg nginx:alpine');
    session.run('docker rm -f fg');

    const plan = interrupt(session, attachmentOf(run.plan));

    expect(plan.steps.flatMap((step) => step.output)).toEqual([]);
    expect(plan.attachment).toBeNull();
  });
});
