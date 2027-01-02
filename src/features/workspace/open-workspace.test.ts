import { createMachine } from '@/engine';
import { loadSavedLab, saveLab } from '@/stores/saved-labs';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { keepSaved, openWorkspace } from './open-workspace';
import type { WorkspacePurpose } from './open-workspace';

const LESSON: WorkspacePurpose = {
  kind: 'lesson',
  lessonId: 'foundations/first-container',
  labId: 'foundations/first-container',
  sceneId: 'overview',
  dataNames: [],
};

function store() {
  return useWorkspaceStore.getState();
}

function run(line: string): void {
  store().submitLine(line);
  store().applyAllSteps();
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the machine of a page', () => {
  it('comes back on the next visit, with its lines', async () => {
    const lab = await openWorkspace(LESSON);
    expect(lab?.tasks).toHaveLength(2);
    expect(store().isRestored).toBe(false);
    const stop = keepSaved(LESSON);
    run('docker run hello-world');
    vi.advanceTimersByTime(600);
    const { machine } = store();
    stop();

    store().openMachine(createMachine('another', Date.now()));
    await openWorkspace(LESSON);
    expect(store()).toMatchObject({
      machine,
      isRestored: true,
      commandHistory: ['docker run hello-world'],
    });
  });

  it('is saved at once when the student leaves the page', async () => {
    await openWorkspace({ kind: 'playground' });
    const stop = keepSaved({ kind: 'playground' });
    run('docker pull alpine');
    expect(loadSavedLab('playground')).toBeNull();
    window.dispatchEvent(new Event('pagehide'));
    expect(loadSavedLab('playground')?.machine).toEqual(store().machine);
    stop();
  });

  it('is always new on the home page', async () => {
    const purpose: WorkspacePurpose = { kind: 'home', firstLine: 'docker run hello-world' };
    await openWorkspace(purpose);
    const stop = keepSaved(purpose);
    run('docker pull alpine');
    stop();
    expect(localStorage).toHaveLength(0);
  });

  it('never goes back in time, also when the clock of the computer did', async () => {
    const savedAtMs = Date.now() + 60_000;
    saveLab('playground', {
      machine: createMachine('playground', savedAtMs),
      commandHistory: [],
      savedAtMs,
    });
    await openWorkspace({ kind: 'playground' });
    expect(store().clockAheadMs).toBe(60_000);
  });
});
