import { findStepPosition } from '@/stores/look-back';
import { useSettingsStore } from '@/stores/settings-store';
import type { Speed } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { isMoving } from './playback-controls';

const LOADING = 'Loading what this command needs.';

/** Which step is shown, and one plain sentence about what it does. */
export function NarrationLine() {
  const isLookingBack = useWorkspaceStore((state) => state.viewedStepIndex !== null);
  const isReplaying = useWorkspaceStore((state) => state.isReplaying);
  const isPlaying = useWorkspaceStore(isMoving);
  const number = useWorkspaceStore((state) => findStepPosition(state)?.number ?? null);
  const total = useWorkspaceStore((state) => findStepPosition(state)?.total ?? null);
  const narration = useWorkspaceStore((state) => findStepPosition(state)?.step.narration ?? null);
  const isLoading = useWorkspaceStore((state) => state.isLoading);
  const speed = useSettingsStore((settings) => settings.speed);
  const position = number === null ? null : `step ${String(number)} of ${String(total)}`;

  return (
    // Room for three lines, two in a low window, or more on a phone, so that nothing jumps.
    <div className="flex min-h-36 flex-wrap content-start border-t border-line sm:min-h-12 sm:flex-nowrap tall:sm:min-h-18">
      <p className="flex h-10 flex-1 items-center pl-4 font-mono text-label font-medium text-muted tabular-nums sm:h-9 sm:flex-none">
        {describePosition(position, isLookingBack && !isReplaying, isReplaying)}
      </p>
      {isLookingBack && (
        <button
          type="button"
          data-owns-space
          onClick={useWorkspaceStore.getState().returnToNow}
          className="h-10 shrink-0 border border-line-strong px-4 font-mono text-label font-medium hover:bg-hover sm:order-last"
        >
          Back to now
        </button>
      )}
      <p className="w-full px-4 text-small sm:w-auto sm:flex-1 sm:py-1.5">
        {isLoading
          ? LOADING
          : (narration ?? 'Type a command in the shell to see what it does here.')}
      </p>
      <p aria-live="polite" className="sr-only">
        {isLoading && LOADING}
        {!isLoading && shouldAnnounce(isPlaying, speed) && narration}
      </p>
    </div>
  );
}

function describePosition(
  position: string | null,
  isLookingBack: boolean,
  isReplaying: boolean,
): string {
  if (position === null) {
    return 'No step yet';
  }
  if (isLookingBack) {
    return `Viewing ${position}`;
  }
  const text = isReplaying ? `Replay, ${position}` : position;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Fast steps would be read over each other, so then only the last one is announced. */
function shouldAnnounce(isPlaying: boolean, speed: Speed): boolean {
  return !isPlaying || speed === 0.5 || speed === 1;
}
