import { readdirSync, readFileSync } from 'node:fs';
import { z } from 'astro/zod';
import {
  applyEvents,
  planAnswer,
  planElapsedTime,
  planInterrupt,
  planLine,
  planWhileAttached,
} from '@/engine';
import type { Attachment, CommandPlan, Machine } from '@/engine';
import { loadLab } from '@/labs/load-lab';

/*
 * A lesson may show only output that the simulator really prints. This runs the commands of
 * each lesson in order, and looks for every <Output> in what they printed. The one exception
 * is a table of older Docker versions, which the page labels as such.
 */

const LESSONS_FOLDER = new URL('./lessons/', import.meta.url);
const NOW_MS = Date.UTC(2027, 0, 1);
/** Time to read and to type before the next command, so that a table shows real ages. */
const PAUSE_MS = 10_000;
/** The page looks once a second at what is due. */
const SECOND_MS = 1000;
/** The new table and the older one come from the same command. Only this option brings it back. */
const OLDER_TABLE_COMMAND = 'docker images --format table';

interface LessonParts {
  labId: string | null;
  commands: string[];
  outputs: string[];
  /** Tables that are labelled as output of older Docker versions. */
  olderOutputs: string[];
  /** The mistakes of "Break it", each with the output that the lesson shows for it. */
  mistakes: { command: string; output: string }[];
}

/** The lines are written as JSON, apart from the comma after the last one. */
const OUTPUT = /<Output\s+(?:isTable\s+)?lines=\{(\[[\s\S]*?\])\}\s*\/>/;
const OUTPUTS = new RegExp(OUTPUT, 'g');
const OLDER_OUTPUTS = /<Output\s+olderDocker\s+lines=\{(\[[\s\S]*?\])\}\s*\/>/g;
const COMMAND_THEN_OUTPUT = new RegExp(
  `<CommandBlock command="([^"]+)" />\\s*${OUTPUT.source}`,
  'g',
);

function readOutput(list = '[]'): string {
  return z
    .array(z.string())
    .parse(JSON.parse(list.replace(/,\s*\]$/, ']')))
    .join('\n');
}

function readLesson(path: string): LessonParts {
  const text = readFileSync(new URL(path, LESSONS_FOLDER), 'utf8');
  const labId = /^labId: (.+)$/m.exec(text)?.[1] ?? 'null';
  return {
    labId: labId === 'null' ? null : labId,
    commands: [...text.matchAll(/<CommandBlock command="([^"]+)" \/>/g)].map(
      (match) => match[1] ?? '',
    ),
    outputs: [...text.matchAll(OUTPUTS)].map((match) => readOutput(match[1])),
    olderOutputs: [...text.matchAll(OLDER_OUTPUTS)].map((match) => readOutput(match[1])),
    mistakes: [...readSection(text, 'Break it').matchAll(COMMAND_THEN_OUTPUT)].map(
      ([, command = '', output]) => ({ command, output: readOutput(output) }),
    ),
  };
}

function readSection(text: string, heading: string): string {
  const [, section = ''] = text.split(`## ${heading}\n`);
  return section.split('\n## ')[0] ?? '';
}

interface PrintedCommand {
  command: string;
  text: string;
}

/** A student at the shell, who reads for a while after each command. */
class Student {
  private nowMs = NOW_MS;
  private attachment: Attachment | null = null;

  constructor(private machine: Machine) {}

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
    return steps.flatMap((step) => {
      this.machine = applyEvents(this.machine, step.events);
      this.nowMs += step.durationMs;
      return step.output.map(({ text }) => text);
    });
  }
}

async function printCommands({ labId, commands }: LessonParts): Promise<PrintedCommand[]> {
  if (labId === null) {
    return [];
  }
  const student = new Student((await loadLab(labId)).createStartingMachine(NOW_MS));
  return commands.map((command) => ({ command, text: student.run(command).join('\n') }));
}

const lessonFiles = readdirSync(LESSONS_FOLDER, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.mdx'))
  .map((path) => path.replaceAll('\\', '/'));

describe.each(lessonFiles)('%s', (path) => {
  it('shows only output that its commands print', async () => {
    const lesson = readLesson(path);
    const printed = (await printCommands(lesson)).map(({ text }) => text).join('\n');
    for (const output of lesson.outputs) {
      expect(printed).toContain(output);
    }
  });

  it('labels a table of older Docker versions, and gives it the values of this machine', async () => {
    const { olderOutputs, ...lesson } = readLesson(path);
    const commands = lesson.commands.flatMap((command) => [command, OLDER_TABLE_COMMAND]);
    const printed = (await printCommands({ ...lesson, olderOutputs, commands })).map(
      ({ text }) => text,
    );
    for (const output of olderOutputs) {
      expect(printed).toContain(output);
    }
  });

  it('shows a mistake with everything it prints', async () => {
    const lesson = readLesson(path);
    const printed = await printCommands(lesson);
    for (const { command, output } of lesson.mistakes) {
      // The same command may have worked earlier in the lesson.
      const texts = printed.filter((each) => each.command === command).map(({ text }) => text);
      expect(texts).toContain(output);
    }
    // A lesson with commands has at least one mistake to read.
    expect(lesson.mistakes.length > 0).toBe(lesson.commands.length > 0);
  });

  it('writes each <Output> in the form that this test can read', () => {
    const text = readFileSync(new URL(path, LESSONS_FOLDER), 'utf8');
    const { outputs, olderOutputs } = readLesson(path);
    expect(outputs.length + olderOutputs.length).toBe([...text.matchAll(/<Output\b/g)].length);
  });
});
