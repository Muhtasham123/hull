import { applyEvents, createMachine, planLine } from '@/engine';
import type { Machine } from '@/engine';
import { forgetSavedLab, loadSavedLab, saveLab } from './saved-labs';
import type { SavedLab } from './saved-labs';

const NOW_MS = Date.UTC(2027, 0, 1);

function machineAfter(...lines: string[]): Machine {
  let machine = createMachine('test', NOW_MS);
  for (const line of lines) {
    const events = planLine(line, machine, NOW_MS).steps.flatMap((step) => step.events);
    machine = applyEvents(machine, events);
  }
  return machine;
}

function labWith(machine: Machine, savedAtMs = NOW_MS): SavedLab {
  return { machine, commandHistory: ['docker ps'], savedAtMs };
}

beforeEach(() => {
  localStorage.clear();
});

describe('saved labs', () => {
  it('gives back a machine with everything a student can make, unchanged', () => {
    const machine = machineAfter(
      'docker run hello-world',
      'docker run -d --name web -p 8080:80 -e MODE=test --memory 256m --restart always nginx',
      'docker run -d --name db -v data:/var/lib/postgresql -e POSTGRES_PASSWORD=x postgres:17-alpine',
      'docker run -d --name cache --tmpfs /tmp -v /home/student:/work:ro redis:alpine',
      'docker exec web touch /tmp/note',
      'mkdir notes && echo hi > notes/a.txt',
      'docker run -it --name box alpine',
    );
    expect(machine.sessions).toHaveLength(2);
    saveLab('a', labWith(machine));
    expect(loadSavedLab('a')).toEqual(labWith(machine));
  });

  it('finds nothing for a lab that was never opened or was forgotten', () => {
    expect(loadSavedLab('a')).toBeNull();
    saveLab('a', labWith(machineAfter()));
    forgetSavedLab('a');
    expect(loadSavedLab('a')).toBeNull();
  });

  it('ignores a machine that is damaged or breaks its own rules', () => {
    const machine = machineAfter('docker run hello-world');
    saveLab('a', labWith({ ...machine, images: {} }));
    expect(loadSavedLab('a')).toBeNull();
    localStorage.setItem('hull:lab:a', '{"version":1,"data":{"machine":{}}}');
    expect(loadSavedLab('a')).toBeNull();
  });

  it('keeps the five labs that were used last', () => {
    const machine = machineAfter();
    for (const [index, labId] of ['a', 'b', 'c', 'd', 'e'].entries()) {
      saveLab(labId, labWith(machine, NOW_MS + index));
    }
    saveLab('a', labWith(machine, NOW_MS + 10));
    saveLab('f', labWith(machine, NOW_MS + 11));
    const kept = ['a', 'b', 'c', 'd', 'e', 'f'].filter((labId) => loadSavedLab(labId) !== null);
    expect(kept).toEqual(['a', 'c', 'd', 'e', 'f']);
  });
});
