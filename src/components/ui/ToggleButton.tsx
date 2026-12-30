import { clsx } from 'clsx';

export interface ToggleButtonProps {
  label: string;
  isOn: boolean;
  onToggle: () => void;
}

/** A button that stays on until it is pressed again. */
export function ToggleButton({ label, isOn, onToggle }: ToggleButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onToggle}
      className={clsx(
        'h-10 border-b-2 px-3 font-mono text-label font-medium hover:bg-hover',
        isOn ? 'border-accent text-text' : 'border-transparent text-muted',
      )}
    >
      {label}
    </button>
  );
}
