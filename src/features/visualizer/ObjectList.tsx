import { clsx } from 'clsx';
import { isThinPlate } from './nodes/NodeContent';
import { isFrame } from './scenes/node-texts';
import type { Box, NodeKind, SceneGraph, SceneNode } from './visualizer-types';

/** What an object is, for someone who does not see its shape and color. */
export const KIND_NAMES: Readonly<Record<NodeKind, string>> = {
  client: 'command line',
  daemon: 'daemon',
  image: 'image',
  layer: 'layer',
  container: 'container',
  network: 'network',
  door: 'published port',
  port: 'port in the container',
  volume: 'volume',
  'host-folder': 'folder',
  registry: 'registry',
  internet: 'outside world',
  process: 'process',
  memory: 'bar for',
  kernel: 'core of the system',
  'cluster-node': 'computer',
  instruction: 'line',
  stage: 'stage',
};

export interface ObjectListProps {
  graph: SceneGraph;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/**
 * Every object once more, as words. Each entry lies over its object in the picture, so the
 * same buttons serve the pointer, the keyboard and a screen reader.
 */
export function ObjectList({ graph, selectedId, onSelect }: ObjectListProps) {
  return (
    <ul aria-label="Objects in the picture">
      {graph.nodes.map((node) => (
        <li key={node.id}>
          {/* A plate of a layer that is still coming is too thin to press. */}
          {isThinPlate(node) ? (
            <span className="sr-only">{describeNode(node)}</span>
          ) : (
            <ObjectButton
              graph={graph}
              box={hitBox(node)}
              name={describeNode(node)}
              isSelected={node.id === selectedId}
              onPress={() => {
                onSelect(node.id);
              }}
            />
          )}
        </li>
      ))}
      {graph.markers.map((marker) => (
        <li key={marker.id}>
          <ObjectButton
            graph={graph}
            box={marker}
            name={`${marker.label}: ${marker.hiddenNodes.map(({ label }) => label).join(', ')}`}
            isSelected={marker.id === selectedId}
            onPress={() => {
              onSelect(marker.id);
            }}
          />
        </li>
      ))}
    </ul>
  );
}

export function describeNode(node: SceneNode): string {
  const owner = node.ownerName === null ? '' : ` of ${node.ownerName}`;
  const parts = [`${KIND_NAMES[node.kind]} ${node.label}${owner}`, node.status, node.detail];
  return parts.filter((part) => part !== null).join(', ');
}

/** A frame has other objects on it, so only its title can be pressed. */
function hitBox(node: SceneNode): Box {
  const { x, y, width, height } = node;
  return { x, y, width, height: isFrame(node) ? 48 : height };
}

interface ObjectButtonProps {
  graph: SceneGraph;
  box: Box;
  name: string;
  isSelected: boolean;
  onPress: () => void;
}

function ObjectButton({ graph, box, name, isSelected, onPress }: ObjectButtonProps) {
  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={isSelected}
      onClick={onPress}
      style={{
        left: toPercent(box.x, graph.width),
        top: toPercent(box.y, graph.height),
        width: toPercent(box.width, graph.width),
        height: toPercent(box.height, graph.height),
      }}
      className={clsx(
        'absolute border-2',
        isSelected ? 'border-text' : 'border-transparent hover:border-line-strong',
      )}
    />
  );
}

function toPercent(length: number, whole: number): string {
  return `${String((length / whole) * 100)}%`;
}
