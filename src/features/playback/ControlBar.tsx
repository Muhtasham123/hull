import { Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { IconButton } from '@/components/ui/IconButton';
import { ToggleButton } from '@/components/ui/ToggleButton';
import { findStepPosition } from '@/stores/look-back';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import {
  canContinue,
  canReplay,
  isMoving,
  replay,
  SPEEDS,
  togglePlaying,
  toggleStepMode,
} from './playback-controls';

/** Pause, step, replay, speed and step mode. */
export function ControlBar() {
  const { speed, isStepMode, setSpeed } = useSettingsStore();
  const isPlaying = useWorkspaceStore(isMoving);
  const canPlay = useWorkspaceStore(canContinue);
  const isReplayable = useWorkspaceStore((state) => canReplay(state, speed));
  const hasPrevious = useWorkspaceStore((state) => (findStepPosition(state)?.number ?? 0) > 1);
  const { showPreviousStep, showNextStep } = useWorkspaceStore.getState();

  return (
    <div
      role="group"
      aria-label="Playback"
      data-owns-space
      className="flex min-h-10 flex-wrap items-center gap-x-4 border-t border-line px-2"
    >
      <div className="flex">
        <IconButton
          icon={StepBack}
          name="Previous step"
          shortcut="Left"
          isAvailable={hasPrevious}
          onPress={showPreviousStep}
        />
        <IconButton
          icon={isPlaying ? Pause : Play}
          name={isPlaying ? 'Pause' : 'Continue'}
          shortcut="Space"
          isAvailable={isPlaying || canPlay}
          onPress={togglePlaying}
        />
        <IconButton
          icon={StepForward}
          name="Next step"
          shortcut="Right"
          isAvailable={canPlay && !isPlaying}
          onPress={showNextStep}
        />
        <IconButton
          icon={RotateCcw}
          name={speed === 'instant' ? 'Replay needs a slower speed' : 'Replay'}
          shortcut="R"
          isAvailable={isReplayable}
          onPress={replay}
        />
      </div>
      <ChoiceGroup name="Speed" choices={SPEEDS} value={speed} onChoose={setSpeed} />
      <ToggleButton label="Step mode" isOn={isStepMode} onToggle={toggleStepMode} />
    </div>
  );
}
