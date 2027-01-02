import { describe, expect, it } from 'vitest';
import { LineSession } from '../testing/line-session';
import type { MachineEvent } from '../types/events';

/** What the Build scene gets to know from the events of a build. */

function eventsOfBuild(dockerfile: readonly string[]): MachineEvent[] {
  const session = new LineSession();
  for (const line of dockerfile) {
    session.run(`echo '${line}' >> Dockerfile`);
  }
  return session.run('docker build -t app .').plan.steps.flatMap(({ events }) => events);
}

function stagesOf(events: readonly MachineEvent[]) {
  return events.flatMap((event) => (event.type === 'trace.build-planned' ? event.stages : []));
}

function stepsOf(events: readonly MachineEvent[]) {
  return events.flatMap((event) => (event.type === 'trace.build-step' ? [event.line] : []));
}

function failedLinesOf(events: readonly MachineEvent[]) {
  return events.flatMap((event) => (event.type === 'trace.build-failed' ? [event.line] : []));
}

describe('the outline of a build', () => {
  it('has the lines of each stage, and what each one makes', () => {
    const events = eventsOfBuild([
      'ARG BASE=alpine',
      'FROM $BASE AS one',
      'RUN echo hi > /hi',
      'FROM alpine AS unused',
      'FROM alpine',
      'ENV A=1',
      'COPY --from=one /hi /hi',
    ]);

    expect(
      stagesOf(events).map(({ name, isNeeded, lines }) => ({
        name,
        isNeeded,
        lines: lines.map(({ line, makes }) => `${String(line)} ${makes}`),
      })),
    ).toEqual([
      { name: 'one', isNeeded: true, lines: ['1 nothing', '2 base', '3 layer'] },
      { name: 'unused', isNeeded: false, lines: ['4 base'] },
      { name: null, isNeeded: true, lines: ['5 base', '6 nothing', '7 layer'] },
    ]);
    expect(stepsOf(events)).toEqual([3, 7]);
    expect(failedLinesOf(events)).toEqual([]);
  });

  it('names the line that stopped the build', () => {
    expect(failedLinesOf(eventsOfBuild(['FROM alpine', 'RUN false']))).toEqual([2]);
    expect(failedLinesOf(eventsOfBuild(['FROM alpine', 'COPY gone.txt /']))).toEqual([2]);
  });

  it('shows the lines of a file that Docker cannot read', () => {
    const events = eventsOfBuild(['# a note', 'FROM alpine', 'RUNN echo hi']);

    expect(stagesOf(events).flatMap(({ lines }) => lines.map(({ text }) => text))).toEqual([
      'FROM alpine',
      'RUNN echo hi',
    ]);
    expect(failedLinesOf(events)).toEqual([3]);
  });
});
