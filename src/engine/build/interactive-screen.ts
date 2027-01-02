import type { OutputLine, OutputTone } from '../types/plan';
import { formatSeconds } from './vertex';
import type { BuildScript, Vertex } from './vertex';

/*
 * The screen of a build in a terminal: a list that is drawn again and again in the same
 * place. Recorded in docs/real-output/23-builds.md, in a terminal with 160 columns.
 */

/** While it runs, only the newest lines are shown, so that the list fits on a small screen. */
const RUNNING_LINES = 9;
/** A name that would become shorter than this is left out. */
const SHORTEST_NAME = 12;
const LOG_RULE = '------';

type Row = Pick<OutputLine, 'text' | 'tone'>;

/** As the real list: blue for what is finished, yellow for canceled and red for an error. */
const TONES: Readonly<Record<Vertex['state'], OutputTone>> = {
  done: 'info',
  cached: 'info',
  canceled: 'warning',
  error: 'error',
};

export interface BuildScreen {
  begin: () => OutputLine[];
  /** The screen when this vertex starts. Those before it are finished. */
  start: (index: number, elapsedMs: number) => OutputLine[];
  end: (elapsedMs: number) => OutputLine[];
  /** What stands there when Ctrl+C stops the build during this vertex. */
  cancel: (index: number, elapsedMs: number) => OutputLine[];
}

export class InteractiveScreen implements BuildScreen {
  /** What stands in each row, so that only changed rows are printed again. */
  private readonly rows: Row[] = [];
  private readonly width: number;

  constructor(
    private readonly script: BuildScript,
    terminalColumns: number,
  ) {
    this.width = terminalColumns - 1;
  }

  begin(): OutputLine[] {
    return [plainLine('')];
  }

  start(index: number, elapsedMs: number): OutputLine[] {
    const { vertices } = this.script;
    const total = this.countVertices(index);
    const finished = vertices.slice(0, index).flatMap((vertex) => this.describe(vertex));
    const running = this.row(` => ${vertices[index]?.name ?? ''}`, '0.0s');
    const header = this.header({ elapsedMs, done: index, total, isFinished: false });
    return this.draw([header, ...[...finished, running].slice(-RUNNING_LINES)]);
  }

  end(elapsedMs: number): OutputLine[] {
    const { vertices, skippedSteps, warnings, excerpt } = this.script;
    const done = vertices.length;
    const header = this.header({
      elapsedMs,
      done,
      total: done + skippedSteps,
      isFinished: done > 0 && skippedSteps === 0,
    });
    const list = vertices.flatMap((vertex) => this.describe(vertex));
    const failures = vertices.flatMap((vertex) => describeFailure(vertex, vertex.log));
    return [
      ...this.draw([header, ...list]),
      ...[...failures, ...warnings, ...excerpt].map((text) => plainLine(text)),
    ];
  }

  cancel(index: number, elapsedMs: number): OutputLine[] {
    const { vertices } = this.script;
    const list = vertices.slice(0, index).flatMap((vertex) => this.describe(vertex));
    const total = this.countVertices(index);
    const header = this.header({ elapsedMs, done: index + 1, total, isFinished: false });
    const stopped = vertices[index];
    const last =
      stopped === undefined
        ? []
        : [
            this.row(
              ` => CANCELED ${stopped.name}`,
              formatSeconds(stopped.durationMs / 2),
              'warning',
            ),
          ];
    return [header, ...list, ...last].map(toRow);
  }

  /** Docker knows all steps only after it has read the Dockerfile. */
  private countVertices(index: number): number {
    const { vertices, graphStart, error, skippedSteps } = this.script;
    const exportCount = error === null ? 1 : 0;
    const inGraph = Math.max(index + 1, vertices.length - exportCount + skippedSteps);
    return index >= graphStart ? inGraph : index + 1;
  }

  private header(state: { elapsedMs: number; done: number; total: number; isFinished: boolean }) {
    const counts = `(${String(state.done)}/${String(state.total)})`;
    const finished = state.isFinished ? ' FINISHED' : '';
    const left = `[+] Building ${formatSeconds(state.elapsedMs)} ${counts}${finished}`;
    return this.row(left, 'docker:default');
  }

  private describe(vertex: Vertex): Row[] {
    const tone = TONES[vertex.state];
    const mark = { done: '', cached: 'CACHED ', error: 'ERROR ', canceled: 'CANCELED ' };
    const time = vertex.state === 'cached' && vertex.details.length === 0 ? 0 : vertex.durationMs;
    const details = vertex.details.map(({ text, durationMs, isWarning }) =>
      this.row(
        isWarning === true ? ` => ${text}` : ` => => ${text}`,
        formatSeconds(durationMs),
        isWarning === true ? 'warning' : tone,
      ),
    );
    const note: Row[] =
      vertex.note === null ? [] : [{ text: ` => => # ${vertex.note}`, tone: 'hint' }];
    const name = ` => ${mark[vertex.state]}${vertex.name}`;
    return [this.row(name, formatSeconds(time), tone), ...details, ...note];
  }

  /** The time stands at the right edge, and a long name is cut in front of it. */
  private row(text: string, right: string, tone: OutputTone = 'normal'): Row {
    const room = this.width - right.length - 1;
    if (room < SHORTEST_NAME) {
      return { text, tone };
    }
    return { text: `${text.slice(0, room).padEnd(room + 1)}${right}`, tone };
  }

  private draw(rows: readonly Row[]): OutputLine[] {
    return rows.flatMap((row, index) => {
      const shown = this.rows[index];
      if (shown?.text === row.text && shown.tone === row.tone) {
        return [];
      }
      this.rows[index] = row;
      return [toRow(row, index)];
    });
  }
}

/** A line that is drawn again in the same place. */
function toRow({ text, tone }: Row, index: number): OutputLine {
  return { ...plainLine(text), tone, replaceKey: `build:${String(index)}` };
}

/** The step that failed with what it printed, which stands below the list. */
export function describeFailure(vertex: Vertex, log: Vertex['log']): string[] {
  if (vertex.state !== 'error') {
    return [];
  }
  return [
    LOG_RULE,
    ` > ${vertex.name}:`,
    ...log.map(({ afterMs, text }) => `${formatLogTime(afterMs)} ${text}`.trimEnd()),
    LOG_RULE,
  ];
}

/** Four digits, as in "1.888" and "13.87". */
export function formatLogTime(afterMs: number): string {
  return (afterMs / 1000).toPrecision(4).slice(0, 5);
}

/** A build writes everything to stderr. */
export function plainLine(text: string): OutputLine {
  return { stream: 'stderr', text, tone: 'normal', replaceKey: null, hasNewline: true };
}
