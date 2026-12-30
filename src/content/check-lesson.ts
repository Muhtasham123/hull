/*
 * What every lesson must have (10-curriculum.md, sections 1 and 6). The lesson page runs
 * this while the site is built, and a problem stops the build.
 */

export interface LessonToCheck {
  id: string;
  order: number;
  module: string;
  title: string;
  scene: string;
  labId: string | null;
  /** What the lesson teaches, for the command reference. */
  commands: readonly string[];
  /** The MDX text under the header. */
  body: string;
}

/** What the rest of the site has, for the lesson to refer to. */
export interface LessonSurroundings {
  /** The lessons of the lesson's module, in order. */
  plannedLessons: readonly { id: string; title: string; hasLab: boolean }[];
  labIds: readonly string[];
  builtScenes: readonly string[];
  glossaryIds: readonly string[];
  /** Every way to type a command of the simulator. */
  commandNames: readonly string[];
}

/** The path every lesson follows. The problem comes first and has no heading. */
const SECTIONS = ['The idea', 'See it', 'How it works', 'Break it', 'Lab', 'Remember'];
/** A lesson without a lab has no command either, so there is nothing to see or to break. */
const SECTIONS_WITHOUT_LAB = ['The idea', 'How it works', 'Remember'];
const MOST_CALLOUTS = 2;

/** Everything that is wrong with a lesson, in words. Empty when it can be published. */
export function findLessonProblems(
  lesson: LessonToCheck,
  surroundings: LessonSurroundings,
): string[] {
  return [
    ...checkHeader(lesson, surroundings),
    ...checkSections(lesson),
    ...checkTerms(lesson, surroundings),
  ];
}

function checkHeader(
  { id, order, module, title, scene, labId, commands }: LessonToCheck,
  { plannedLessons, labIds, builtScenes, commandNames }: LessonSurroundings,
): string[] {
  const problems: string[] = [];
  const planned = plannedLessons.find((lesson) => lesson.id === id);
  if (planned === undefined) {
    return [`"${id}" is not a planned lesson of the module "${module}" (src/config/curriculum.ts)`];
  }
  if (plannedLessons.indexOf(planned) !== order - 1) {
    problems.push(`order is ${String(order)}, but the curriculum has it in another place`);
  }
  if (planned.title !== title) {
    problems.push(`the title is "${title}", but the curriculum calls it "${planned.title}"`);
  }
  if (!builtScenes.includes(scene)) {
    problems.push(`the scene "${scene}" is not built yet`);
  }
  if (labId === null && planned.hasLab) {
    problems.push('labId is missing');
  }
  if (labId !== null && !labIds.includes(labId)) {
    problems.push(`there is no lab "${labId}" in src/labs`);
  }
  for (const command of commands) {
    if (!commandNames.includes(command)) {
      problems.push(`the simulator has no command "${command}"`);
    }
  }
  return problems;
}

function checkSections({ body, labId }: LessonToCheck): string[] {
  const problems: string[] = [];
  const headings = [...body.matchAll(/^## (.+)$/gm)].map((match) => (match[1] ?? '').trim());
  if (body.trimStart().startsWith('#')) {
    problems.push('the lesson must start with the problem, before the first heading');
  }
  const wanted = labId === null ? SECTIONS_WITHOUT_LAB : SECTIONS;
  for (const section of wanted) {
    if (!headings.includes(section)) {
      problems.push(`the section "## ${section}" is missing`);
    }
  }
  const found = headings.filter((heading) => wanted.includes(heading));
  if (found.length === wanted.length && found.join() !== wanted.join()) {
    problems.push(`the sections must come in this order: ${wanted.join(', ')}`);
  }
  if (!body.includes('<TryLocally')) {
    problems.push('the section <TryLocally> is missing');
  }
  if (labId !== null && !/<CommandBlock(?![^>]*isLocal)/.test(body)) {
    problems.push('there is no <CommandBlock> to run');
  }
  if ([...body.matchAll(/<Callout\b/g)].length > MOST_CALLOUTS) {
    problems.push(`there are more than ${String(MOST_CALLOUTS)} callouts`);
  }
  return problems;
}

function checkTerms({ body }: LessonToCheck, { glossaryIds }: LessonSurroundings): string[] {
  const ids = [...body.matchAll(/<Term id="([^"]*)"/g)].map((match) => match[1] ?? '');
  const problems = [...new Set(ids)]
    .filter((id) => !glossaryIds.includes(id))
    .map((id) => `the term "${id}" is not in the glossary`);
  const repeated = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  return [
    ...problems,
    ...repeated.map((id) => `the term "${id}" is explained twice, only the first place needs it`),
  ];
}
