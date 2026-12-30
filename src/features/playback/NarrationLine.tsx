import { findStepPosition } from '@/stores/look-back';
import { useSettingsStore } from '@/stores/settings-store';
import type { Speed } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { isMoving } from './playback-controls';

/** Which step is shown, and one plain sentence about what it does. */
export function NarrationLine() {
  const isLookingBack = useWorkspaceStore((state) => state.viewedStepIndex !== null);
  const isReplaying = useWorkspaceStore((state) => state.isReplaying);
  const isPlaying = useWorkspaceStore(isMoving);
  const number = useWorkspaceStore((state) => findStepPosition(state)?.number ?? null);
  const total = useWorkspaceStore((state) => findStepPosition(state)?.total ?? null);
  const narration = useWorkspaceStore((state) => findStepPosition(state)?.step.narration ?? null);
  const speed = useSettingsStore((settings) => settings.speed);
  const position = number === null ? null : `step ${String(number)} of ${String(total)}`;

  return (
    <div className="border-t border-line">
      <div className="flex h-10 items-center justify-between gap-4 pl-4">
        <p className="font-mono text-label font-medium text-muted tabular-nums">
          {describePosition(position, isLookingBack && !isReplaying, isReplaying)}
        </p>
        {isLookingBack && (
          <button
            type="button"
            data-owns-space
            onClick={useWorkspaceStore.getState().returnToNow}
            className="h-10 shrink-0 border border-line-strong px-4 font-mono text-label font-medium hover:bg-hover"
          >
            Back to now
          </button>
        )}
      </div>
      {/* Room for two lines, or four on a phone, so that nothing below ever jumps. */}
      <p className="min-h-26 px-4 text-small sm:min-h-14">
        {narration ?? 'Type a command in the shell to see what it does here.'}
      </p>
      <p aria-live="polite" className="sr-only">
        {shouldAnnounce(isPlaying, speed) ? narration : null}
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
