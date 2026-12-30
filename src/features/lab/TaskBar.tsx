import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { LabDefinition } from '@/labs/lab-types';
import { useProgressStore } from '@/stores/progress-store';
import { ResetQuestion } from './ResetQuestion';
import { TaskItem } from './TaskItem';

export interface TaskBarProps {
  lab: LabDefinition;
  lessonId: string;
  onReset: () => void;
}

const NONE_DONE: readonly string[] = [];

/** The tasks of the lab: one line that names the next task, and a list that opens above it. */
export function TaskBar({ lab, lessonId, onReset }: TaskBarProps) {
  const doneTaskIds = useProgressStore(
    (state) => state.lessons[lessonId]?.doneTaskIds ?? NONE_DONE,
  );
  const [isOpen, setIsOpen] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [hintCounts, setHintCounts] = useState<Readonly<Record<string, number>>>({});

  const nextTask = lab.tasks.find(({ id }) => !doneTaskIds.includes(id));
  const doneCount = lab.tasks.filter(({ id }) => doneTaskIds.includes(id)).length;
  const summary =
    nextTask === undefined ? 'All tasks are done. This lesson is complete.' : nextTask.instruction;

  function showHint(taskId: string): void {
    setHintCounts((counts) => ({ ...counts, [taskId]: (counts[taskId] ?? 0) + 1 }));
  }

  function handleReset(): void {
    setIsAsking(false);
    setHintCounts({});
    onReset();
  }

  return (
    <section aria-label="Tasks" className="shrink-0 border-t border-line bg-raised">
      {isOpen && (
        <div className="max-h-72 overflow-y-auto border-b border-line px-4 py-3">
          <h2 className="font-mono text-label font-medium">Lab: {lab.title}</h2>
          <ul className="mt-2 space-y-3">
            {lab.tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                isDone={doneTaskIds.includes(task.id)}
                shownHintCount={hintCounts[task.id] ?? 0}
                onShowHint={() => {
                  showHint(task.id);
                }}
              />
            ))}
          </ul>
        </div>
      )}
      {isAsking ? (
        <ResetQuestion
          onReset={handleReset}
          onCancel={() => {
            setIsAsking(false);
          }}
        />
      ) : (
        <div className="flex min-h-11 items-center gap-3 pr-2">
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => {
              setIsOpen(!isOpen);
            }}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-3 px-4 text-left hover:bg-hover"
          >
            {isOpen ? (
              <ChevronDown aria-hidden="true" size={18} className="shrink-0" />
            ) : (
              <ChevronUp aria-hidden="true" size={18} className="shrink-0" />
            )}
            <span className="shrink-0 font-mono text-label font-medium tabular-nums">
              Tasks {doneCount}/{lab.tasks.length}
            </span>{' '}
            {/* A phone has no room for it. There a tap opens the list. */}
            <span className="min-w-0 truncate text-small text-muted max-sm:sr-only">{summary}</span>
          </button>
          {nextTask !== undefined && !isOpen && (
            <Button
              label="Hint"
              onPress={() => {
                setIsOpen(true);
                if ((hintCounts[nextTask.id] ?? 0) === 0) {
                  showHint(nextTask.id);
                }
              }}
            />
          )}
          <Button
            label="Reset lab"
            onPress={() => {
              setIsAsking(true);
            }}
          />
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {doneCount > 0 ? `${String(doneCount)} of ${String(lab.tasks.length)} tasks done.` : null}
      </p>
    </section>
  );
}
