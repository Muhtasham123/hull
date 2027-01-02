import {
  applyEvents,
  planAnswer,
  planElapsedTime,
  planInterrupt,
  planLine,
  planWhileAttached,
} from '@/engine';
import type { Attachment, CommandPlan, Machine, OutputLine } from '@/engine';
import type { LabDefinition } from '@/labs/lab-types';
import { loadLab } from '@/labs/load-lab';

const NOW_MS = Date.UTC(2027, 0, 1);
/** Time to read and to type before the next command, so that a table shows real ages. */
const PAUSE_MS = 10_000;
/** The page looks once a second at what is due. */
const SECOND_MS = 1000;

/** A student at the shell, who reads for a while after each command. */
export class Student {
  private nowMs = NOW_MS;
  private attachment: Attachment | null = null;

  /** The machine of a lesson page is the one of its lab. */
  machine: Machine;

  constructor(lab: LabDefinition) {
    this.machine = lab.createStartingMachine(NOW_MS);
  }

  static async openLesson(labId: string): Promise<Student> {
    return new Student(await loadLab(labId));
  }

  run(command: string): string[] {
    const lines = this.play(planLine(command, this.machine, this.nowMs));
    if (this.attachment?.kind === 'question') {
      // Every lesson that shows a question tells the student to say yes.
      lines.push(...this.play(planAnswer(this.attachment, 'y', this.machine, this.nowMs)));
    }
    lines.push(...this.read());
    if (this.attachment !== null) {
      // And after every command that keeps the shell, to press Ctrl+C.
      lines.push(...this.play(planInterrupt(this.attachment, this.machine, this.nowMs)));
    }
    return lines;
  }

  /** What a command prints that goes on while the student reads, such as "docker logs -f". */
  private read(): string[] {
    const lines: string[] = [];
    for (let passedMs = 0; passedMs < PAUSE_MS; passedMs += SECOND_MS) {
      this.nowMs += SECOND_MS;
      const events = planElapsedTime(this.machine, this.nowMs);
      this.machine = applyEvents(this.machine, events);
      const plan =
        this.attachment === null
          ? null
          : planWhileAttached(this.attachment, {
              machine: this.machine,
              events,
              nowMs: this.nowMs,
              terminalColumns: 80,
            });
      lines.push(...(plan === null ? [] : this.play(plan)));
    }
    return lines;
  }

  private play({ steps, attachment }: CommandPlan): string[] {
    this.attachment = attachment;
    const output = steps.flatMap((step) => {
      this.machine = applyEvents(this.machine, step.events);
      this.nowMs += step.durationMs;
      return step.output;
    });
    return readScreen(output);
  }
}

/** What stays on the screen: "docker build" and "docker pull" write over their own lines. */
function readScreen(output: readonly OutputLine[]): string[] {
  const rows: string[] = [];
  const rowOfKey = new Map<string, number>();
  for (const { text, replaceKey } of output) {
    const row = replaceKey === null ? undefined : rowOfKey.get(replaceKey);
    if (row !== undefined) {
      rows[row] = text;
      continue;
    }
    rows.push(text);
    if (replaceKey !== null) {
      rowOfKey.set(replaceKey, rows.length - 1);
    }
  }
  return rows;
}
