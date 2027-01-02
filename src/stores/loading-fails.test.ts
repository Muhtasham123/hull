import { createMachine } from '@/engine';
import { forgetEngineData } from '@/engine/data/engine-data';
import { useWorkspaceStore } from './workspace-store';

vi.mock('@/engine/data/nginx-latest.data', () => {
  throw new Error('The connection is gone.');
});

it('says that the data did not come, and never that an image does not exist', async () => {
  forgetEngineData();
  const { openMachine, submitLine } = useWorkspaceStore.getState();
  openMachine(createMachine('test', 0));
  submitLine('docker pull nginx');
  await vi.waitFor(() => {
    expect(useWorkspaceStore.getState().isLoading).toBe(false);
  });
  const { outputBatches, hasCrashed, playbackStatus } = useWorkspaceStore.getState();

  expect(outputBatches.flatMap(({ lines }) => lines.map(({ text }) => text))).toEqual([
    'A part of the simulator could not be loaded, so this command did not run.',
    'hint: check your internet connection and type it again, or reload the page.',
  ]);
  expect({ hasCrashed, playbackStatus }).toEqual({ hasCrashed: false, playbackStatus: 'idle' });
});
