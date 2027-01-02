import { clsx } from 'clsx';
import { useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { isPlanRunning } from '@/stores/playback-state';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { PlaybackFollower } from './follow-playback';
import { useMachineViewStore } from './machine-view-store';
import { MachinePicture } from './MachinePicture';
import { ObjectList } from './ObjectList';
import { findScrollTop } from './scroll-to-news';
import type { SceneGraph, SceneId } from './visualizer-types';

const SCENES: readonly { value: SceneId; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'network', label: 'Network' },
  { value: 'layers', label: 'Layers' },
  { value: 'build', label: 'Build' },
  { value: 'kernel', label: 'Kernel' },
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
  return (
    // On a phone five tabs stand closer together, and on the smallest ones they scroll.
    <div className="min-w-0 max-sm:-ml-2 max-sm:overflow-x-auto max-sm:[&_button]:px-2">
      <ChoiceGroup name="Scene" choices={choices} value={sceneId} onChoose={onOpen} />
    </div>
  );
}

export interface MachineViewProps {
  onSelect: PlaybackFollower['selectObject'];
}

/**
 * The picture of the machine, as large as fits the room it is given. In a small room it
 * scrolls, so that its text stays readable.
 */
export function MachineView({ onSelect }: MachineViewProps) {
  const graph = useMachineViewStore((state) => state.graph);
  const motions = useMachineViewStore((state) => state.motions);
  const selectedId = useMachineViewStore((state) => state.selectedId);
  // While a command plays, the note would tell the student to do what they just did.
  const isBusy = useWorkspaceStore(isPlanRunning);
  const roomRef = useRef<HTMLDivElement>(null);
  useScrollToNews(roomRef, graph);
  return (
    <div
      ref={roomRef}
      // An empty picture has nothing to scroll to, and nothing in it that Tab could reach.
      className={clsx(
        '@container-size h-full',
        graph.nodes.length === 0 ? 'overflow-hidden' : 'overflow-auto',
      )}
    >
      {/* As wide as its height allows: the drawing is 1200 by 720. */}
      <div className="relative mx-auto w-[min(100cqw,100cqh*5/3)] min-w-148.5">
        <MachinePicture graph={graph} motions={motions} />
        <ObjectList graph={graph} selectedId={selectedId} onSelect={onSelect} />
        {isEmpty(graph) && !isBusy && <EmptyNote sceneId={graph.sceneId} />}
      </div>
    </div>
  );
}

/** Keeps what a step changes in sight when the picture is higher than its room. */
function useScrollToNews(roomRef: RefObject<HTMLDivElement | null>, graph: SceneGraph): void {
  const lastGraph = useRef(graph);
  useLayoutEffect(() => {
    const before = lastGraph.current;
    lastGraph.current = graph;
    const room = roomRef.current;
    if (room === null || room.scrollHeight <= room.clientHeight) {
      return;
    }
    const scale = room.scrollHeight / graph.height;
    const top = findScrollTop(before, graph, {
      top: room.scrollTop / scale,
      height: room.clientHeight / scale,
    });
    if (top !== null) {
      room.scrollTop = top * scale;
    }
  }, [roomRef, graph]);
}

function isEmpty({ nodes }: SceneGraph): boolean {
  return nodes.every(
    ({ kind }) => !['image', 'layer', 'container', 'volume', 'stage'].includes(kind),
  );
}

function EmptyNote({ sceneId }: { sceneId: SceneId }) {
  return (
    // Inside the box of the host, and on a phone in the part that shows without scrolling.
    <p
      className={clsx(
        'pointer-events-none absolute top-2/5 w-52 text-small text-balance text-muted sm:w-auto sm:text-center',
        // In the Network scene it stands between the wall of the computer and the network.
        sceneId === 'network' ? 'left-[36%] sm:right-[19%]' : 'left-[17%] sm:right-[4%]',
      )}
    >
      {sceneId === 'build'
        ? 'No build yet. Run docker build in the shell, and watch here what each line of the Dockerfile makes.'
        : 'Nothing here yet. Run a command in the shell, and watch here what it does.'}
    </p>
  );
}
