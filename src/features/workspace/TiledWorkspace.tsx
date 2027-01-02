import { clsx } from 'clsx';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { Splitter } from '@/components/ui/Splitter';
import { useEditorStore } from '@/features/editor/editor-store';
import { TaskBar } from '@/features/lab/TaskBar';
import type { LabDefinition } from '@/labs/lab-types';
import { MachinePanel } from './MachinePanel';
import type { MachinePanelProps } from './MachinePanel';
import type { WorkspacePurpose } from './open-workspace';
import { PlaygroundBar } from './PlaygroundBar';
import { ShellTile } from './ShellTile';
import { useIsWide } from './use-is-wide';
import { ViewSwitcher } from './ViewSwitcher';
import type { ViewId } from './ViewSwitcher';

export interface TiledWorkspaceProps extends Omit<MachinePanelProps, 'inspector'> {
  purpose: Exclude<WorkspacePurpose, { kind: 'home' }>;
  lab: LabDefinition | null;
  onReset: () => void;
}

/** The element of the lesson page that holds the text and the workspace. */
const LESSON_SELECTOR = '[data-lesson]';
/** From docs/05-theme.md, section 5. The lesson page starts with the same width. */
const THEORY_SHARE = { usual: 42, smallest: 25, largest: 60 };
const MACHINE_SHARE = { smallest: 25, largest: 80 };
/** Under this height, as on many laptops, the shell would have too few rows. */
const TALL_WINDOW = '(min-height: 48rem)';

function chooseMachineShare(isLesson: boolean): number {
  if (!isLesson) {
    return 55;
  }
  return window.matchMedia(TALL_WINDOW).matches ? 64 : 56;
}

/**
 * The parts of the workspace side by side like tiled windows, with lines between them that
 * move. On a narrow screen one part is shown at a time, chosen in the bar at the bottom.
 */
export function TiledWorkspace({
  purpose,
  lab,
  onReset,
  openScene,
  selectObject,
}: TiledWorkspaceProps) {
  const isLesson = purpose.kind === 'lesson';
  const rootRef = useRef<HTMLDivElement>(null);
  const tilesRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<Exclude<ViewId, 'editor'>>(isLesson ? 'lesson' : 'shell');
  const [theoryShare, setTheoryShare] = useState(THEORY_SHARE.usual);
  const [machineShare, setMachineShare] = useState(() => chooseMachineShare(isLesson));
  const isWide = useIsWide();
  const { isShown: isEditing, show: showEditor, hide: hideEditor } = useEditorStore();

  function findLesson(): HTMLElement | null {
    return rootRef.current?.closest<HTMLElement>(LESSON_SELECTOR) ?? null;
  }

  // The lesson text is not part of React, so the page is told what to show and how wide.
  useEffect(() => {
    rootRef.current?.closest<HTMLElement>(LESSON_SELECTOR)?.setAttribute('data-view', view);
  }, [view]);
  useEffect(() => {
    rootRef.current
      ?.closest<HTMLElement>(LESSON_SELECTOR)
      ?.style.setProperty('--theory-share', `${String(theoryShare)}%`);
  }, [theoryShare]);

  function handleInsert(): void {
    // The shell can take the focus only once it is visible.
    flushSync(() => {
      setView('shell');
    });
  }

  // The editor is in the place of the shell. On a narrow screen it has its own name in the bar.
  function handleChoose(chosen: ViewId): void {
    if (chosen === 'editor') {
      showEditor();
    } else if (chosen === 'shell') {
      hideEditor();
    }
    setView(chosen === 'editor' ? 'shell' : chosen);
  }

  const hiddenUnless = (shown: typeof view) => (view === shown ? undefined : 'max-lg:invisible');
  return (
    <div ref={rootRef} className="flex h-full min-h-0">
      {isLesson && (
        <div className="flex max-lg:hidden">
          <Splitter
            name="Width of the lesson text"
            orientation="vertical"
            share={theoryShare}
            smallest={THEORY_SHARE.smallest}
            largest={THEORY_SHARE.largest}
            findWhole={findLesson}
            onMove={setTheoryShare}
          />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <div
          ref={tilesRef}
          style={{ '--machine-share': `${String(machineShare)}%` } as CSSProperties}
          className={clsx(
            'grid min-h-0 flex-1 max-lg:grid-cols-[minmax(0,1fr)] max-lg:grid-rows-[minmax(0,1fr)] max-lg:*:col-start-1 max-lg:*:row-start-1',
            isLesson
              ? 'lg:grid-cols-[minmax(0,1fr)] lg:grid-rows-[minmax(0,var(--machine-share))_auto_minmax(0,1fr)]'
              : 'lg:grid-cols-[minmax(37.25rem,var(--machine-share))_auto_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]',
          )}
        >
          <div className={clsx('min-h-0', hiddenUnless('machine'))}>
            <MachinePanel
              inspector={isWide && !isLesson ? 'below' : 'over'}
              openScene={openScene}
              selectObject={selectObject}
            />
          </div>
          <div className="flex max-lg:hidden">
            <Splitter
              name="Size of the machine view"
              orientation={isLesson ? 'horizontal' : 'vertical'}
              share={machineShare}
              smallest={MACHINE_SHARE.smallest}
              largest={MACHINE_SHARE.largest}
              findWhole={() => tilesRef.current}
              onMove={setMachineShare}
            />
          </div>
          <div className={clsx('relative min-h-0', hiddenUnless('shell'))}>
            {/* The shell measures the room it has, so it must not decide about it. */}
            <ShellTile onInsert={handleInsert} />
          </div>
        </div>
        {lab !== null && isLesson && (
          <TaskBar lab={lab} lessonId={purpose.lessonId} onReset={onReset} />
        )}
        {!isLesson && <PlaygroundBar onReset={onReset} />}
      </div>
      <ViewSwitcher
        view={view === 'shell' && isEditing ? 'editor' : view}
        hasLesson={isLesson}
        onChoose={handleChoose}
      />
    </div>
  );
}
