import { Check } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/Button';
import type { LabTask } from '@/labs/lab-types';

export interface TaskItemProps {
  task: Pick<LabTask, 'instruction' | 'hints'>;
  isDone: boolean;
  shownHintCount: number;
  onShowHint: () => void;
}

/** One task with its square. Nobody can tick it by hand: the machine decides. */
export function TaskItem({ task, isDone, shownHintCount, onShowHint }: TaskItemProps) {
  const shownHints = task.hints.slice(0, shownHintCount);
  const hasMoreHints = shownHintCount < task.hints.length;
  return (
    <li>
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={clsx(
            'mt-0.5 flex size-5 shrink-0 items-center justify-center border',
            isDone ? 'border-success bg-success text-on-accent' : 'border-line-strong',
          )}
        >
          {isDone && <Check size={16} strokeWidth={3} />}
        </span>
        <p className={clsx('min-w-0 flex-1 text-small', isDone && 'text-muted')}>
          <span className="sr-only">{isDone ? 'Done: ' : 'To do: '}</span>
          {task.instruction}
        </p>
        {!isDone && hasMoreHints && (
          <Button label={shownHintCount === 0 ? 'Hint' : 'Next hint'} onPress={onShowHint} />
        )}
      </div>
      {!isDone && (
        <ol aria-live="polite" className="ml-8 space-y-1 text-small text-info">
          {shownHints.map((hint, index) => (
            <li key={hint}>
              Hint {index + 1}: {hint}
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}
