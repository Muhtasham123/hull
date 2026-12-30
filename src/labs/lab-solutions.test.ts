import { findDoneTasks } from './find-done-tasks';
import { listLabIds, loadLab, readLabId } from './load-lab';
import { solveLab } from './solve-lab';

const NOW_MS = Date.UTC(2027, 0, 1);

describe('readLabId', () => {
  it('drops the numbers and the ending', () => {
    expect(readLabId('./03-containers/port-publishing.lab.ts')).toBe('containers/port-publishing');
  });
});

describe('loadLab', () => {
  it('says which lab is missing', async () => {
    await expect(loadLab('foundations/nothing')).rejects.toThrow(
      'There is no lab "foundations/nothing".',
    );
  });
});

describe.each(listLabIds())('the lab %s', (labId) => {
  it('has the ID its file name says', async () => {
    expect((await loadLab(labId)).id).toBe(labId);
  });

  it('has nothing done at the start and everything at the end', async () => {
    const lab = await loadLab(labId);
    const machine = lab.createStartingMachine(NOW_MS);
    expect(findDoneTasks(lab, { machine, startingMachine: machine, history: [] })).toEqual([]);
    expect([...solveLab(lab, NOW_MS)].sort()).toEqual(lab.tasks.map(({ id }) => id).sort());
  });

  it('has two to five tasks, each with two or three hints', async () => {
    const { tasks } = await loadLab(labId);
    expect(tasks.length).toBeGreaterThanOrEqual(2);
    expect(tasks.length).toBeLessThanOrEqual(5);
    for (const { hints } of tasks) {
      expect(hints.length).toBeGreaterThanOrEqual(2);
      expect(hints.length).toBeLessThanOrEqual(3);
    }
  });
});
