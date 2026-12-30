import type { Ref } from 'react';

export interface ButtonProps {
  label: string;
  buttonRef?: Ref<HTMLButtonElement>;
  onPress: () => void;
}

/** The secondary button: an outline, and words that say what it does. */
export function Button({ label, buttonRef, onPress }: ButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onPress}
      className="h-10 shrink-0 border border-line-strong px-3 font-mono text-label font-medium hover:bg-hover"
    >
      {label}
    </button>
  );
}
