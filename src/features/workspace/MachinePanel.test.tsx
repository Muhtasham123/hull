import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMachine } from '@/engine';
import { followPlayback } from '@/features/visualizer/follow-playback';
import type { PlaybackFollower } from '@/features/visualizer/follow-playback';
import { OVERVIEW_SCENE } from '@/features/visualizer/scenes/overview-scene';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { MachinePanel } from './MachinePanel';

let follower: PlaybackFollower;

function store() {
  return useWorkspaceStore.getState();
}

function run(line: string): void {
  act(() => {
    store().submitLine(line);
    store().applyAllSteps();
  });
}

function button(name: string | RegExp): HTMLElement {
  return screen.getByRole('button', { name });
}

beforeEach(() => {
  useSettingsStore.setState({ speed: 1, isStepMode: false });
  store().openMachine(createMachine('test', Date.UTC(2027, 0, 1)));
  follower = followPlayback({ scene: OVERVIEW_SCENE, prefersReducedMotion: () => true });
  render(
    <>
      <MachinePanel
        inspector="below"
        openScene={follower.openScene}
        selectObject={follower.selectObject}
      />
      <input aria-label="Shell" />
    </>,
  );
});

afterEach(() => {
  act(() => {
    follower.stop();
  });
});

describe('the narration', () => {
  it('says which step is shown and what it does', () => {
    expect(screen.getByText('No step yet')).toBeInTheDocument();
    run('docker pull alpine');
    expect(screen.getByText('Step 7 of 7')).toBeInTheDocument();
    expect(
      screen.getAllByText('The layers are stacked into the image alpine:latest.'),
    ).toHaveLength(2);
  });

  it('announces only the end of a command at 2x', () => {
    act(() => {
      useSettingsStore.getState().setSpeed(2);
      store().submitLine('docker pull alpine');
      store().applyNextStep();
      store().applyNextStep();
    });
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).toBeEmptyDOMElement();
    act(() => {
      store().applyAllSteps();
    });
    expect(live).toHaveTextContent('The layers are stacked into the image alpine:latest.');
  });
});

describe('the control bar', () => {
  it('looks back, says so, and comes back to now', async () => {
    const user = userEvent.setup();
    run('docker pull alpine');
    await user.click(button('Previous step'));
    expect(screen.getByText('Viewing step 6 of 7')).toBeInTheDocument();
    await user.click(button('Back to now'));
    expect(screen.getByText('Step 7 of 7')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Back to now' })).not.toBeInTheDocument();
  });

  it('pauses and continues with one button', async () => {
    const user = userEvent.setup();
    act(() => {
      store().submitLine('docker pull alpine');
    });
    await user.click(button('Pause'));
    expect(store().playbackStatus).toBe('paused');
    await user.click(button('Continue'));
    expect(store().playbackStatus).toBe('playing');
  });

  it('has nothing to press before the first command', () => {
    for (const name of ['Previous step', 'Continue', 'Next step', 'Replay']) {
      expect(button(name)).toHaveAttribute('aria-disabled', 'true');
    }
  });

  it('says why nothing can be replayed at instant speed', async () => {
    run('docker pull alpine');
    await userEvent.setup().click(button('Instant'));
    expect(button('Replay needs a slower speed')).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('the shortcuts', () => {
  it('work while the focus is in the view', async () => {
    const user = userEvent.setup();
    run('docker pull alpine');
    button('command line Client').focus();
    await user.keyboard('1');
    expect(useSettingsStore.getState().speed).toBe(0.5);
    await user.keyboard('0');
    expect(useSettingsStore.getState().speed).toBe('instant');
    await user.keyboard('3');
    expect(useSettingsStore.getState().speed).toBe(2);
    await user.keyboard('S');
    expect(useSettingsStore.getState().isStepMode).toBe(true);
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByText('Viewing step 6 of 7')).toBeInTheDocument();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByText('Step 7 of 7')).toBeInTheDocument();
    await user.keyboard('r');
    expect(store().isReplaying).toBe(true);
    await user.keyboard(' ');
    expect(store().isReplaying).toBe(false);
    expect(useSettingsStore.getState().isStepMode).toBe(true);
  });

  it('do nothing while the focus is somewhere else', async () => {
    const user = userEvent.setup();
    run('docker pull alpine');
    await user.click(screen.getByRole('textbox', { name: 'Shell' }));
    await user.keyboard('1230RrSs {ArrowLeft}');
    expect(useSettingsStore.getState()).toMatchObject({ speed: 1, isStepMode: false });
    expect(store()).toMatchObject({ viewedStepIndex: null, isReplaying: false });
  });

  it('leave the space to a focused control, and other key combinations to the browser', async () => {
    const user = userEvent.setup();
    run('docker pull alpine');
    button('Step mode').focus();
    await user.keyboard(' ');
    expect(useSettingsStore.getState().isStepMode).toBe(true);
    await user.keyboard('{Control>}r{/Control}');
    expect(store().isReplaying).toBe(false);
  });
});

describe('the focus', () => {
  it('stays in the view when the focused object or button goes away', async () => {
    const user = userEvent.setup();
    run('docker run -d --name web nginx');
    button(/^container web/).focus();
    await user.keyboard('r');
    expect(screen.queryByRole('button', { name: /^container web/ })).not.toBeInTheDocument();
    await user.keyboard(' ');
    expect(store().isReplaying).toBe(false);

    button('Back to now').focus();
    await user.keyboard('{Enter}');
    await user.keyboard('3');
    expect(useSettingsStore.getState().speed).toBe(2);
  });

  it('is not taken from the shell', async () => {
    const user = userEvent.setup();
    run('docker run -d --name web nginx');
    button(/^container web/).focus();
    await user.click(screen.getByRole('textbox', { name: 'Shell' }));
    run('docker rm -f web');
    expect(screen.getByRole('textbox', { name: 'Shell' })).toHaveFocus();
  });
});

describe('the inspector', () => {
  it('opens with Enter, follows the machine and closes again', async () => {
    const user = userEvent.setup();
    run('docker run -d --name web -p 8080:80 nginx');
    button(/^container web/).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: 'Container web' })).toBeInTheDocument();
    expect(screen.getByText('172.17.0.2')).toBeInTheDocument();

    run('docker rm -f web');
    expect(screen.getByText('The selected object is not here at this step.')).toBeInTheDocument();
    run('docker run -d --name web nginx');
    await user.click(button(/^container web/));
    await user.click(button('Close the details'));
    expect(screen.getByText('Select an object in the picture to inspect it.')).toBeInTheDocument();
  });

  it('lists what "+N more" hides', async () => {
    const user = userEvent.setup();
    const names = Array.from({ length: 13 }, (_, index) => `web-${String(index + 1)}`);
    run(names.map((name) => `docker create --name ${name} nginx`).join(' && '));
    await user.click(button('+1 more: web-13'));
    await user.click(button('web-13 created'));
    expect(screen.getByRole('heading', { name: 'Container web-13' })).toBeInTheDocument();
  });
});

describe('the scenes', () => {
  it('are only those that exist', () => {
    const scenes = screen.getByRole('group', { name: 'Scene' });
    expect(scenes).toHaveTextContent(/^OverviewNetworkLayersBuildKernel$/);
  });

  it('change with a press', async () => {
    run('docker pull alpine');
    await userEvent.setup().click(button('Layers'));
    expect(
      await screen.findByRole('img', { name: /^Image alpine:latest: 1 layer/ }),
    ).toBeInTheDocument();
    expect(button('Layers')).toHaveAttribute('aria-pressed', 'true');
  });
});
