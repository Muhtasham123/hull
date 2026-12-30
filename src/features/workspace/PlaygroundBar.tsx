import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ResetQuestion } from '@/features/lab/ResetQuestion';

export interface PlaygroundBarProps {
  onReset: () => void;
}

/** The bar under the playground, where a lesson has its tasks. */
export function PlaygroundBar({ onReset }: PlaygroundBarProps) {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <section aria-label="Machine" className="shrink-0 border-t border-line bg-raised">
      {isAsking ? (
        <ResetQuestion
          onReset={() => {
            setIsAsking(false);
            onReset();
          }}
          onCancel={() => {
            setIsAsking(false);
          }}
        />
      ) : (
        <div className="flex min-h-11 items-center gap-3 pr-2 pl-4">
          <p className="min-w-0 flex-1 text-small text-muted">No tasks here. Try anything.</p>
          <Button
            label="Reset machine"
            onPress={() => {
              setIsAsking(true);
            }}
          />
        </div>
      )}
    </section>
  );
}
