import type { OutputLine } from '../types/plan';
import { describeFailure, formatLogTime, plainLine } from './interactive-screen';
import type { BuildScreen } from './interactive-screen';
import { formatSeconds } from './vertex';
import type { BuildScript, Vertex } from './vertex';

/*
 * "--progress=plain", and every build without a terminal: one line after the other, with the
 * number of the step in front. Recorded in docs/real-output/23-builds.md.
 */

/** So much of the log is repeated below a step that failed. */
const REPEATED_LOG_LINES = 10;

export class PlainScreen implements BuildScreen {
  constructor(private readonly script: BuildScript) {}

  begin(): OutputLine[] {
    return this.script.vertices.length === 0
      ? []
      : [plainLine('#0 building with "default" instance using docker driver')];
  }

  start(index: number): OutputLine[] {
    const vertex = this.script.vertices[index];
    if (vertex === undefined) {
      return [];
    }
    const before = this.finish(index - 1);
    return [...before, '', `#${String(index + 1)} ${vertex.name}`].map((text) => plainLine(text));
  }

  end(): OutputLine[] {
    const { vertices, warnings, excerpt } = this.script;
    const failures = vertices.flatMap((vertex) =>
      describeFailure(vertex, vertex.log.slice(-REPEATED_LOG_LINES)),
    );
    const below = [...failures, ...warnings, ...excerpt];
    return [...this.finish(vertices.length - 1), ...below].map((text) => plainLine(text));
  }

  cancel(index: number): OutputLine[] {
    return [plainLine(`#${String(index + 1)} CANCELED`)];
  }

  private finish(index: number): string[] {
    const vertex = this.script.vertices[index];
    if (vertex === undefined) {
      return [];
    }
    const lines = [
      ...vertex.details.flatMap(describeDetail),
      ...vertex.log.map(({ afterMs, text }) => `${formatLogTime(afterMs)} ${text}`.trimEnd()),
      ...(vertex.note === null ? [] : [vertex.note]),
      describeEnd(vertex),
    ];
    return lines.map((text) => `#${String(index + 1)} ${text}`);
  }
}

/** What takes longer is announced first. */
function describeDetail({ text, durationMs, isWarning }: Vertex['details'][number]): string[] {
  if (isWarning === true) {
    return [text];
  }
  const end = `${text} ${formatSeconds(durationMs)} done`;
  const isCount = /^transferring|\d+B$/.test(text);
  return durationMs >= 100 && !isCount ? [text, end] : [end];
}

function describeEnd(vertex: Vertex): string {
  switch (vertex.state) {
    case 'cached':
      return 'CACHED';
    case 'canceled':
      return 'CANCELED';
    case 'error':
      return `ERROR: ${vertex.error ?? ''}`;
    case 'done':
      return `DONE ${formatSeconds(vertex.durationMs)}`;
  }
}
