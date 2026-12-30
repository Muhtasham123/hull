import { clsx } from 'clsx';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { isPlanRunning } from '@/stores/playback-state';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { PlaybackFollower } from './follow-playback';
import { useMachineViewStore } from './machine-view-store';
import { MachinePicture } from './MachinePicture';
import { ObjectList } from './ObjectList';
import type { SceneGraph, SceneId } from './visualizer-types';

const SCENES: readonly { value: SceneId; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'layers', label: 'Layers' },
];

export interface SceneTabsProps {
  onOpen: PlaybackFollower['openScene'];
}

/** Chooses what the picture shows. A dot marks the scene that shows what just happened. */
export function SceneTabs({ onOpen }: SceneTabsProps) {
  const sceneId = useMachineViewStore((state) => state.graph.sceneId);
  const sceneWithNews = useMachineViewStore((state) => state.sceneWithNews);
  const choices = SCENES.map((scene) => ({
    ...scene,
    news: scene.value === sceneWithNews ? 'shows what just happened' : undefined,
  }));
  return <ChoiceGroup name="Scene" choices={choices} value={sceneId} onChoose={onOpen} />;
}

export interface MachineViewProps {
  onSelect: PlaybackFollower['selectObject'];
  /** True when the picture must fit the height it is given, not only the width. */
  isFitted?: boolean;
}

/** The picture of the machine. On a narrow screen it scrolls, so that its text stays readable. */
export function MachineView({ onSelect, isFitted = false }: MachineViewProps) {
  const graph = useMachineViewStore((state) => state.graph);
  const motions = useMachineViewStore((state) => state.motions);
  const selectedId = useMachineViewStore((state) => state.selectedId);
  // While a command plays, the note would tell the student to do what they just did.
  const isBusy = useWorkspaceStore(isPlanRunning);
  return (
    <div className={isFitted ? '@container-size h-full overflow-auto' : 'overflow-x-auto'}>
      <div
        className={clsx(
          'relative min-w-148.5',
          // As wide as its height allows: the drawing is 1200 by 720.
          isFitted && 'mx-auto w-[min(100cqw,100cqh*5/3)]',
        )}
      >
        <MachinePicture graph={graph} motions={motions} />
        <ObjectList graph={graph} selectedId={selectedId} onSelect={onSelect} />
        {isEmpty(graph) && !isBusy && <EmptyNote />}
      </div>
    </div>
  );
}

function isEmpty({ nodes }: SceneGraph): boolean {
  return nodes.every(({ kind }) => !['image', 'layer', 'container', 'volume'].includes(kind));
}

function EmptyNote() {
  return (
    <p className="pointer-events-none absolute inset-x-0 top-1/2 px-8 text-center text-small text-muted">
      Nothing here yet. Run a command in the shell, and watch here what it does.
    </p>
  );
}
