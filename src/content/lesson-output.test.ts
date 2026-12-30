import { readdirSync, readFileSync } from 'node:fs';
import { applyEvents, planLine } from '@/engine';
import { loadLab } from '@/labs/load-lab';

/*
 * A lesson may show only output that the simulator really prints. This runs the commands of
 * each lesson in order, and looks for every <Output> in what they printed.
 */

const LESSONS_FOLDER = new URL('./lessons/', import.meta.url);
const NOW_MS = Date.UTC(2027, 0, 1);

interface LessonParts {
  labId: string | null;
  commands: string[];
  outputs: string[];
}

function readLesson(path: string): LessonParts {
  const text = readFileSync(new URL(path, LESSONS_FOLDER), 'utf8');
  const labId = /^labId: (.+)$/m.exec(text)?.[1] ?? 'null';
  return {
    labId: labId === 'null' ? null : labId,
    commands: [...text.matchAll(/<CommandBlock command="([^"]+)" \/>/g)].map(
      (match) => match[1] ?? '',
    ),
    outputs: [...text.matchAll(/<Output\s+text=\{`([^`]*)`\}\s*\/>/g)].map(
      (match) => match[1] ?? '',
    ),
  };
}

async function printCommands({ labId, commands }: LessonParts): Promise<string> {
  if (labId === null) {
    return '';
  }
  let machine = (await loadLab(labId)).createStartingMachine(NOW_MS);
  const printed: string[] = [];
  for (const command of commands) {
    const { steps } = planLine(command, machine, NOW_MS);
    machine = applyEvents(
      machine,
      steps.flatMap((step) => step.events),
    );
    printed.push(...steps.flatMap((step) => step.output.map(({ text }) => text)));
  }
  return printed.join('\n');
}

const lessonFiles = readdirSync(LESSONS_FOLDER, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.mdx'))
  .map((path) => path.replaceAll('\\', '/'));

describe.each(lessonFiles)('%s', (path) => {
  it('shows only output that its commands print', async () => {
    const lesson = readLesson(path);
    const printed = await printCommands(lesson);
    for (const output of lesson.outputs) {
      expect(printed).toContain(output);
    }
  });

  it('writes each <Output> in the form that this test can read', () => {
    const text = readFileSync(new URL(path, LESSONS_FOLDER), 'utf8');
    expect(readLesson(path).outputs).toHaveLength([...text.matchAll(/<Output\b/g)].length);
  });
});
