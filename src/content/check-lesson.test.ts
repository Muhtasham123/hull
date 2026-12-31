import { findLessonProblems } from './check-lesson';
import type { LessonSurroundings, LessonToCheck } from './check-lesson';

const SURROUNDINGS: LessonSurroundings = {
  plannedLessons: [
    { id: 'containers/lifecycle', title: 'The life of a container', hasLab: true },
    { id: 'containers/ports', title: 'Publishing ports', hasLab: true },
    { id: 'containers/thoughts', title: 'Thoughts', hasLab: false },
  ],
  labIds: ['containers/ports'],
  builtScenes: ['overview'],
  glossaryIds: ['port'],
  commandNames: ['docker run', 'curl'],
};

const BODY = `
Nothing answers on this <Term id="port">port</Term>.

## The idea

## See it

<CommandBlock command="docker run -p 8080:80 nginx" />

## How it works

## Break it

## Lab

<TryLocally>

</TryLocally>

## Remember
`;

const LESSON: LessonToCheck = {
  id: 'containers/ports',
  order: 2,
  module: 'containers',
  title: 'Publishing ports',
  scene: 'overview',
  labId: 'containers/ports',
  commands: ['docker run', 'curl'],
  body: BODY,
};

function problemsOf(changed: Partial<LessonToCheck>): string[] {
  return findLessonProblems({ ...LESSON, ...changed }, SURROUNDINGS);
}

describe('findLessonProblems', () => {
  it('finds nothing wrong with a complete lesson', () => {
    expect(problemsOf({})).toEqual([]);
  });

  it.each(['The idea', 'See it', 'How it works', 'Break it', 'Lab', 'Remember'])(
    'misses the section "%s"',
    (section) => {
      expect(problemsOf({ body: BODY.replace(`## ${section}\n`, '') })).toEqual([
        `the section "## ${section}" is missing`,
      ]);
    },
  );

  it('wants the sections in order, and the problem before them', () => {
    const swapped = BODY.replace('## The idea', '## X')
      .replace('## See it', '## The idea')
      .replace('## X', '## See it');
    expect(problemsOf({ body: swapped })[0]).toMatch(/^the sections must come in this order/);
    expect(problemsOf({ body: BODY.replace(/Nothing.*\n/, '') })).toEqual([
      'the lesson must start with the problem, before the first heading',
    ]);
  });

  it('wants a command to run and a part for the own computer', () => {
    const local = BODY.replace('<CommandBlock ', '<CommandBlock isLocal ');
    expect(problemsOf({ body: local })).toEqual(['there is no <CommandBlock> to run']);
    expect(problemsOf({ body: BODY.replace('<TryLocally>', '') })).toEqual([
      'the section <TryLocally> is missing',
    ]);
  });

  it('compares the header with the curriculum, the labs and the scenes', () => {
    expect(problemsOf({ id: 'containers/port' })[0]).toContain('is not a planned lesson');
    expect(problemsOf({ order: 1 })[0]).toContain('order is 1');
    expect(problemsOf({ title: 'Ports' })[0]).toContain('calls it "Publishing ports"');
    expect(problemsOf({ scene: 'network' })).toEqual(['the scene "network" is not built yet']);
    expect(problemsOf({ labId: 'containers/port' })).toEqual([
      'there is no lab "containers/port" in src/labs',
    ]);
    expect(problemsOf({ labId: null })).toEqual(['labId is missing']);
    expect(problemsOf({ commands: ['docker fly'] })).toEqual([
      'the simulator has no command "docker fly"',
    ]);
  });

  it('lets a lesson that only explains go without a lab and the parts with a command', () => {
    const body = BODY.replace(/## (See it|Break it|Lab)\n/g, '').replace(/<CommandBlock.*\n/, '');
    const lesson = { id: 'containers/thoughts', title: 'Thoughts', order: 3, labId: null, body };
    expect(problemsOf(lesson)).toEqual([]);
    expect(problemsOf({ ...lesson, body: body.replace('## How it works', '') })).toEqual([
      'the section "## How it works" is missing',
    ]);
  });

  it('checks the terms and the number of callouts', () => {
    expect(problemsOf({ body: `${BODY}<Term id="socket">socket</Term>` })).toEqual([
      'the term "socket" is not in the glossary',
    ]);
    expect(problemsOf({ body: `${BODY}<Term id="port">port</Term>` })[0]).toContain('twice');
    const callouts = '<Callout kind="note">x</Callout>\n'.repeat(3);
    expect(problemsOf({ body: BODY + callouts })).toEqual(['there are more than 2 callouts']);
  });
});
