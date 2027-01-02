import { X } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import type { Machine } from '@/engine';
import type { MoreMarker, SceneNode } from '../visualizer-types';
import { describeBuildPart } from './describe-build-part';
import { describeObject } from './describe-object';
import type { ObjectDetails } from './describe-object';

export interface InspectorProps {
  machine: Machine;
  selectedId: string | null;
  nodes: readonly SceneNode[];
  markers: readonly MoreMarker[];
  onSelect: (id: string | null) => void;
}

/** What the picture has no room for: all facts about the selected object. */
export function Inspector({ machine, selectedId, nodes, markers, onSelect }: InspectorProps) {
  const marker = markers.find(({ id }) => id === selectedId);
  if (marker !== undefined) {
    return <HiddenObjects marker={marker} onSelect={onSelect} />;
  }
  if (selectedId === null) {
    return (
      <p className="p-4 text-small text-muted">Select an object in the picture to inspect it.</p>
    );
  }
  const details = describeObject(selectedId, machine) ?? describeDrawn(selectedId, nodes, markers);
  if (details === null) {
    return (
      <p className="p-4 text-small text-muted">The selected object is not here at this step.</p>
    );
  }
  return (
    <div className="p-4 pt-2">
      <div className="flex items-center justify-between gap-4">
        <h3 className="min-w-0 font-mono text-label font-medium break-all">
          <span className="text-muted">{details.kind}</span> {details.name}
        </h3>
        <IconButton
          icon={X}
          name="Close the details"
          tooltipAlign="right"
          onPress={() => {
            onSelect(null);
          }}
        />
      </div>
      <p className="text-small text-muted">{details.explanation}</p>
      <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 font-mono text-label">
        {details.facts.map(({ name, value }) => (
          <div key={`${name} ${value}`} className="contents">
            <dt className="text-muted">{name}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Something that only the picture knows, such as a line of a Dockerfile. */
function describeDrawn(
  id: string,
  nodes: readonly SceneNode[],
  markers: readonly MoreMarker[],
): ObjectDetails | null {
  const hidden = markers.flatMap(({ hiddenNodes }) => hiddenNodes);
  const part = [...nodes, ...hidden].find((candidate) => candidate.id === id);
  return part === undefined ? null : describeBuildPart(part);
}

/** The list that "+4 more" opens. */
function HiddenObjects({
  marker,
  onSelect,
}: {
  marker: MoreMarker;
  onSelect: InspectorProps['onSelect'];
}) {
  return (
    <div className="p-4 pt-2">
      <h3 className="flex h-10 items-center font-mono text-label font-medium">
        {marker.label} without a place in the picture
      </h3>
      <ul>
        {marker.hiddenNodes.map(({ id, label, status }) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => {
                onSelect(id);
              }}
              className="flex min-h-10 w-full items-center gap-4 px-2 text-left font-mono text-label hover:bg-hover"
            >
              <span className="min-w-0 break-all">{label}</span>{' '}
              {status !== null && <span className="text-muted">{status}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
