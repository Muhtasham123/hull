import { clsx } from 'clsx';
import type { LucideIcon } from 'lucide-react';
import { Tooltip } from './Tooltip';
import type { TooltipProps } from './Tooltip';

export interface IconButtonProps {
  icon: LucideIcon;
  name: string;
  /** The key that does the same, shown in the tooltip. */
  shortcut?: string;
  /** An unavailable button keeps the focus, so that the keyboard does not lose its place. */
  isAvailable?: boolean;
  tooltipAlign?: TooltipProps['align'];
  onPress: () => void;
}

export function IconButton({
  icon: Icon,
  name,
  shortcut,
  isAvailable = true,
  tooltipAlign = 'left',
  onPress,
}: IconButtonProps) {
  return (
    <Tooltip text={shortcut === undefined ? name : `${name} (${shortcut})`} align={tooltipAlign}>
      <button
        type="button"
        aria-label={name}
        aria-disabled={!isAvailable}
        onClick={isAvailable ? onPress : undefined}
        className={clsx(
          'flex size-10 items-center justify-center',
          isAvailable ? 'text-text hover:bg-hover' : 'cursor-default text-line-strong',
        )}
      >
        <Icon aria-hidden="true" size={20} />
      </button>
    </Tooltip>
  );
}
