import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';

export interface ResetQuestionProps {
  onReset: () => void;
  onCancel: () => void;
}

/** Asks before the student's containers and files go away. */
export function ResetQuestion({ onReset, onCancel }: ResetQuestionProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);
  return (
    <div role="group" aria-label="Reset" className="flex flex-wrap items-center gap-3 px-4 py-1">
      <p className="min-w-0 flex-1 text-small">
        Start again with a new machine? Everything you made here is removed.
      </p>
      <Button buttonRef={cancelRef} label="Keep my work" onPress={onCancel} />
      <Button label="Yes, reset" onPress={onReset} />
    </div>
  );
}
