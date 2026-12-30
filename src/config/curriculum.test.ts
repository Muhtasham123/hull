import { readFileSync } from 'node:fs';
import { PLANNED_LESSONS } from './curriculum';
import { MODULE_IDS } from './modules';

/** "| 2 | Your first container | `foundations/first-container` | ... | Lab goal |" */
const LESSON_ROW = /^\| (\d+) \| ([^|]+) \| `([a-z]+\/[a-z-]+)` \|.*\| ([^|]+) \|$/gm;

function readDocument() {
  const text = readFileSync(new URL('../../docs/10-curriculum.md', import.meta.url), 'utf8');
  return [...text.matchAll(LESSON_ROW)].map(([, order, title = '', id = '', goal = '']) => ({
    order: Number(order),
    title: title.replaceAll('`', ''),
    id,
    hasLab: !goal.startsWith('None'),
  }));
}

describe('PLANNED_LESSONS', () => {
  it('lists the lessons of the curriculum document, in its order', () => {
    const planned = MODULE_IDS.flatMap((moduleId) =>
      PLANNED_LESSONS[moduleId].map((lesson, index) => ({ ...lesson, order: index + 1 })),
    );
    expect(planned).toEqual(readDocument());
    expect(planned).toHaveLength(61);
  });

  it('keeps each lesson in the module its address names', () => {
    for (const moduleId of MODULE_IDS) {
      for (const { id } of PLANNED_LESSONS[moduleId]) {
        expect(id.startsWith(`${moduleId}/`)).toBe(true);
      }
    }
  });
});
