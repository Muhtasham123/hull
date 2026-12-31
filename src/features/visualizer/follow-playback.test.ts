import { createMachine } from '@/engine';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { followPlayback } from './follow-playback';
import type { PlaybackFollower } from './follow-playback';
import { useMachineViewStore } from './machine-view-store';
import { OVERVIEW_SCENE } from './scenes/overview-scene';
import type { SceneId, SceneNode } from './visualizer-types';

const NOW_MS = Date.UTC(2027, 0, 1);
const LONGER_THAN_ANY_MOTION_MS = 10_000;

let follower: PlaybackFollower;
let isReduced = false;

function store() {
  return useWorkspaceStore.getState();
}

function view() {
  return useMachineViewStore.getState();
}

function run(line: string): void {
  store().submitLine(line);
  store().applyAllSteps();
}

function findDrawn(label: string): SceneNode | undefined {
  return view().graph.nodes.find((node) => node.label === label);
}

/** Plays steps by hand until the one with this title is shown. */
function playUntil(title: string): void {
  for (let count = 0; count < 100; count += 1) {
    // The motions of the step before are over by then.
    vi.advanceTimersByTime(LONGER_THAN_ANY_MOTION_MS);
    store().applyNextStep();
    if (store().currentPlan?.steps[store().appliedStepCount - 1]?.title === title) {
      return;
    }
  }
  throw new Error(`The step "${title}" never came.`);
}

/** Presses the tab of a scene and waits until the scene is loaded. */
async function openScene(sceneId: SceneId): Promise<void> {
  follower.openScene(sceneId);
  await vi.waitFor(() => {
    expect(view().graph.sceneId).toBe(sceneId);
  });
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW_MS });
  isReduced = false;
  useSettingsStore.setState({ speed: 1, isStepMode: false });
  store().openMachine(createMachine('test', NOW_MS));
  follower = followPlayback({ scene: OVERVIEW_SCENE, prefersReducedMotion: () => isReduced });
});

afterEach(() => {
  follower.stop();
  vi.useRealTimers();
});

describe('the picture', () => {
  it('always shows the machine of the step that printed the output', () => {
    store().submitLine('docker run -d --name web -p 8080:80 nginx');
    while (store().playbackStatus === 'playing') {
      store().applyNextStep();
      const container = Object.values(store().machine.containers)[0];
      expect(findDrawn('web')?.status).toBe(container?.status);
    }
    expect(findDrawn('web')).toMatchObject({ status: 'running', detail: 'port 8080:80' });
  });

  it('is right without waiting for its motions', () => {
    store().submitLine('docker run -d --name web nginx');
    playUntil('Create the container');
    expect(findDrawn('web')?.status).toBe('created');
    expect(view().motions).toMatchObject([{ kind: 'appear' }]);

    vi.advanceTimersByTime(LONGER_THAN_ANY_MOTION_MS);
    expect(view().motions).toEqual([]);
    expect(findDrawn('web')?.status).toBe('created');
  });

  it('jumps to the end at instant speed', () => {
    run('docker run -d --name web nginx');
    expect(findDrawn('web')?.status).toBe('running');
    expect(view().motions).toEqual([]);
  });

  it('forgets the layers of a pull that was given up', () => {
    store().submitLine('docker pull nginx');
    playUntil('Download layers');
    expect(view().graph.nodes.filter(({ kind }) => kind === 'layer')).toHaveLength(3);
    store().interrupt();
    store().applyAllSteps();
    expect(view().graph.nodes.filter(({ kind }) => kind === 'layer')).toEqual([]);
    expect(view().graph.nodes.filter(({ kind }) => kind === 'image')).toEqual([]);
  });

  it('keeps containers in their places from command to command', () => {
    run('docker run -d --name one nginx');
    run('docker run -d --name two nginx');
    const place = findDrawn('two');
    run('docker rm -f one');
    expect(findDrawn('two')).toMatchObject({ x: place?.x, y: place?.y });
    run('docker ps');
    expect(findDrawn('two')).toMatchObject({ x: place?.x, y: place?.y });
  });

  it('starts again with a new machine', () => {
    run('docker run -d --name one nginx');
    const [container] = Object.keys(store().machine.containers);
    follower.selectObject(`container:${container ?? ''}`);
    store().openMachine(createMachine('test', NOW_MS));

    expect(findDrawn('one')).toBeUndefined();
    expect(view().selectedId).toBeNull();
  });
});

describe('motions', () => {
  it('wait for their turn, play and are removed', () => {
    store().submitLine('docker pull alpine');
    playUntil('Download layers');
    expect(view().motions.map(({ kind, isWaiting }) => [kind, isWaiting])).toEqual([
      ['travel', false],
      ['fill', true],
    ]);
    vi.advanceTimersByTime(view().motions[1]?.delayMs ?? 0);
    expect(view().motions).toMatchObject([{ kind: 'fill', isWaiting: false }]);
    vi.advanceTimersByTime(LONGER_THAN_ANY_MOTION_MS);
    expect(view().motions).toEqual([]);
  });

  it('play twice as fast at 2x', () => {
    store().submitLine('docker pull alpine');
    playUntil('Read the manifest');
    const normalMs = view().motions.at(-1)?.durationMs ?? 0;
    store().openMachine(createMachine('test', NOW_MS));
    useSettingsStore.getState().setSpeed(2);
    store().submitLine('docker pull alpine');
    playUntil('Read the manifest');
    expect(view().motions.at(-1)?.durationMs).toBe(normalMs / 2);
  });

  it('are only still outlines with reduced motion', () => {
    isReduced = true;
    store().submitLine('docker run -d nginx');
    while (store().playbackStatus === 'playing') {
      store().applyNextStep();
      expect(view().motions.every((motion) => motion.kind === 'highlight' && motion.isStill)).toBe(
        true,
      );
    }
  });

  it('mark the container that holds a port', () => {
    run('docker run -d --name first -p 8080:80 nginx');
    store().submitLine('docker run -d --name second -p 8080:80 nginx');
    playUntil('Port already taken');
    expect(view().motions.at(-1)).toMatchObject({
      kind: 'highlight',
      tone: 'error',
      node: { label: 'first' },
    });
  });

  it('show what happens by itself', () => {
    run('docker run -d --name nap alpine sleep 5');
    vi.setSystemTime(NOW_MS + 60_000);
    store().passTime();
    expect(findDrawn('nap')?.status).toBe('exited (0)');
    expect(view().motions).toMatchObject([{ kind: 'change-status' }]);
  });

  it('end at once when the page is hidden', () => {
    store().submitLine('docker pull alpine');
    playUntil('Read the manifest');
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(view().motions).toEqual([]);
    vi.restoreAllMocks();
  });
});

describe('looking back', () => {
  it('shows the picture of that step without motions, and moves again going forward', () => {
    run('docker run -d --name web nginx');
    store().showPreviousStep();
    expect(findDrawn('web')?.status).toBe('created');
    expect(view().motions).toEqual([]);

    store().showNextStep();
    expect(findDrawn('web')?.status).toBe('running');
    expect(view().motions).toMatchObject([{ kind: 'change-status' }]);
  });

  it('shows the layers that had come by then', () => {
    run('docker pull nginx');
    store().startReplay();
    store().stopReplay();
    while (view().graph.nodes.every(({ kind }) => kind !== 'layer')) {
      store().showNextStep();
    }
    expect(view().graph.nodes.filter(({ kind }) => kind === 'layer')).toHaveLength(3);
  });
});

describe('the time of a step', () => {
  it('lasts until what travels has arrived', () => {
    run('docker run -d -p 8080:80 nginx');
    store().submitLine('curl localhost:8080');
    store().applyNextStep();
    expect(follower.measureStepMs()).toBeGreaterThanOrEqual(900);
  });
});

describe('the scenes', () => {
  it('put a dot on the other scene when only that one shows the step', async () => {
    await openScene('layers');
    store().submitLine('docker pull alpine');
    playUntil('Read the manifest');
    expect(view().sceneWithNews).toBe('overview');
    await openScene('overview');
    expect(view().sceneWithNews).toBeNull();
  });

  it('show the image of the selected container', async () => {
    run('docker run -d --name web nginx');
    run('docker pull alpine');
    const [container] = Object.keys(store().machine.containers);
    follower.selectObject(`container:${container ?? ''}`);
    await openScene('layers');
    expect(view().graph.summary).toMatch(/^Image nginx:latest/);
  });

  it('show another image as soon as it is selected', async () => {
    run('docker pull nginx');
    run('docker pull alpine');
    await openScene('layers');
    expect(view().graph.summary).toMatch(/^Image alpine:latest/);
    follower.selectObject(findDrawn('nginx')?.id ?? null);
    expect(view().graph.summary).toMatch(/^Image nginx:latest/);
    expect(view().selectedId).toMatch(/^image:/);
  });

  it('show the image that gets or loses a name', async () => {
    run('docker pull nginx');
    run('docker pull alpine');
    await openScene('layers');
    run('docker tag nginx my-web:v1');
    expect(view().graph.summary).toMatch(/^Image nginx:latest, my-web:v1/);
    run('docker pull busybox');
    run('docker rmi my-web:v1');
    expect(view().graph.summary).toMatch(/^Image nginx:latest: /);
  });

  it('show the one that was asked for last, however long each takes to load', async () => {
    follower.openScene('layers');
    await openScene('overview');
    await vi.dynamicImportSettled();
    expect(view().graph.sceneId).toBe('overview');
  });
});
