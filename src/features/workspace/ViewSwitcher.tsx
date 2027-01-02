import { useState } from 'react';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { useWorkspaceStore } from '@/stores/workspace-store';

export type ViewId = 'lesson' | 'machine' | 'shell' | 'editor';

export interface ViewSwitcherProps {
  view: ViewId;
  hasLesson: boolean;
  onChoose: (view: ViewId) => void;
}

/** The bar at the bottom of a narrow screen. A dot says that the machine did something. */
export function ViewSwitcher({ view, hasLesson, onChoose }: ViewSwitcherProps) {
  const planNumber = useWorkspaceStore((state) => state.planNumber);
  const [seenPlanNumber, setSeenPlanNumber] = useState(0);
  const isMachineSeen = view === 'machine' || planNumber === 0 || planNumber === seenPlanNumber;

  function handleChoose(chosen: ViewId): void {
    // What played while the machine was shown is seen, also the last plan before leaving it.
    if (view === 'machine' || chosen === 'machine') {
      setSeenPlanNumber(planNumber);
    }
    onChoose(chosen);
  }

  const choices = [
    ...(hasLesson ? [{ value: 'lesson' as const, label: 'Lesson' }] : []),
    {
      value: 'machine' as const,
      label: 'Machine',
      news: isMachineSeen ? undefined : 'shows what your command did',
    },
    { value: 'shell' as const, label: 'Shell' },
    { value: 'editor' as const, label: 'Editor' },
  ];
  return (
    <div className="visible fixed inset-x-0 bottom-0 z-10 flex h-11 items-end justify-center border-t border-line bg-raised lg:hidden">
      <ChoiceGroup name="View" choices={choices} value={view} onChoose={handleChoose} />
    </div>
  );
}
