# 09. Animation specification

How a machine event becomes something a student can see and understand.

## 1. Principles

1. **Every motion teaches one fact.** If nobody can say what a motion explains, delete it.
2. **Same event, same motion, everywhere.** A layer download looks the same in every lesson.
3. **One thing at a time.** At most three objects move at once, and only when they really happen in parallel.
4. **Words go with the picture.** The narration line under the view says what the current step does.
5. **It must work standing still.** Pausing at any step leaves a correct, readable picture.

## 2. From event to picture

1. `buildScene(machine, sceneId, focus)` turns the machine into nodes and lines with positions.
2. `cuesForEvent(event)` turns an event into motions.
3. The view draws the scene **before** the step, plays the motions, then draws the scene **after** the step.

Both functions are pure, live outside React and have unit tests.

```ts title="src/features/visualizer/visualizer-types.ts"
export type SceneId =
  | 'overview'
  | 'layers'
  | 'build'
  | 'network'
  | 'storage'
  | 'registry'
  | 'compose'
  | 'kernel'
  | 'swarm';

export type NodeKind =
  | 'client'
  | 'daemon'
  | 'image'
  | 'layer'
  | 'container'
  | 'network'
  | 'volume'
  | 'host-folder'
  | 'registry'
  | 'internet'
  | 'cluster-node';

export interface SceneNode {
  /** Stays the same for the life of the object, for example "container:5e2c...". */
  id: string;
  kind: NodeKind;
  label: string;
  /** Status in words, such as "running" or "exited (1)". Null when there is none. */
  status: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  parentId: string | null;
}

export interface SceneEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  kind: 'api' | 'network' | 'mount' | 'uses-image' | 'depends-on';
  label: string | null;
}

export interface SceneGraph {
  width: number;
  height: number;
  nodes: SceneNode[];
  edges: SceneEdge[];
  /** Read by screen readers, for example "2 containers running, 3 images". */
  summary: string;
}

export type TravelPayload = 'request' | 'layer' | 'packet' | 'signal' | 'file';

export type AnimationCue =
  /** A new object is drawn in place. */
  | { kind: 'appear'; nodeId: string }
  /** An object leaves. */
  | { kind: 'disappear'; nodeId: string }
  /** Something small moves along the line between two objects. */
  | {
      kind: 'travel';
      fromNodeId: string;
      toNodeId: string;
      payload: TravelPayload;
      label: string | null;
      /** False when it is lost on the way: it stops halfway and turns into a cross. */
      arrives: boolean;
    }
  /** An object is outlined to draw attention to it. */
  | { kind: 'highlight'; nodeId: string; tone: 'accent' | 'error' | 'success' }
  /** A bar fills from left to right, such as a download. */
  | { kind: 'fill'; nodeId: string }
  /** The status word and strip change. */
  | { kind: 'change-status'; nodeId: string };
```

These six motions are the whole vocabulary. Adding a seventh needs a note in [14-decisions.md](14-decisions.md).

## 3. The motions

Times are at 1x speed. The playback speed divides them.

| Motion | What it looks like | Time | Curve |
|---|---|---|---|
| `appear` | The outline draws itself, then the content fades in | 320 ms | `cubic-bezier(0.2, 0, 0, 1)` |
| `disappear` | Content fades, then the outline collapses to its top edge | 220 ms | `cubic-bezier(0.4, 0, 1, 1)` |
| `travel` | A small shape follows the line. Shape depends on the payload. | 450 to 800 ms by distance | `cubic-bezier(0.4, 0, 0.2, 1)` |
| `highlight` | The outline becomes 2 px in the tone's color, then returns | 600 ms | Linear |
| `fill` | A flat bar fills the plate | The step's duration | Linear |
| `change-status` | The old word is replaced by the new one, and the strip changes color | 160 ms | Ease out |

Payload shapes: a request is a small arrow, a layer is a flat plate, a packet is a square, a signal is a diamond, a file is a page. No bouncing, no springs, no spinning.

## 4. Events and their motions

| Event | Motions |
|---|---|
| `trace.api-request` | `travel` request, client to daemon, labelled `POST /containers/create` |
| `trace.registry-request` | `travel` request, daemon to registry |
| `trace.layer-download` | `travel` layer, registry to image area, then `fill` |
| `trace.layer-extract` | `highlight` the layer |
| `trace.layer-upload` | `travel` layer, image to registry. If it already exists: `highlight` the registry instead |
| `trace.build-context-sent` | `travel` file, client to daemon, labelled with the size |
| `trace.build-step` | `highlight` the instruction. Cached: tone `success` and no movement. This contrast is the lesson. |
| `trace.namespaces-created` | Overview: `highlight` container. Kernel scene: one box per namespace appears |
| `trace.cgroup-created` | Kernel scene: gauge appears. Elsewhere none |
| `trace.filesystem-mounted` | `highlight` image, then container |
| `trace.process-signal` | `travel` signal, daemon to container, labelled SIGTERM or SIGKILL |
| `trace.port-conflict` | `highlight` the container that holds the port, tone `error` |
| `trace.dns-lookup` | `travel` request to the network rail and back, labelled with the answer or "no such name" |
| `trace.packet` | `travel` packet. Blocked traffic uses `arrives: false` |
| `image.added`, `container.created`, `volume.created`, `network.created` | `appear` |
| `image.removed`, `container.removed`, `volume.removed`, `network.removed` | `disappear` |
| `image.tagged`, `image.untagged`, `container.renamed` | `highlight` |
| `container.started`, `paused`, `unpaused`, `exited`, `health-changed` | `change-status`. A non-zero exit also gives `highlight` with tone `error` |
| `network.connected`, `network.disconnected` | The plug line appears or disappears |
| `container.logged` | None. The log panel scrolls. |
| `*.file-written`, `*.file-deleted` | Storage scene: `highlight` the place that received the file |
| `registry.*` | `highlight` registry |
| `build-cache.*`, `session.*`, `host.*` | None, except a container shell opening gives `highlight` |

## 5. Scenes

All scenes use a drawing area of 1200 by 720 units that scales to the panel.

| Scene | Shows | Used in modules |
|---|---|---|
| **Overview** | Client on the left. The Docker host in the middle: daemon, images, containers, networks and volumes. Registry on the right. | 1 to 3, playground |
| **Layers** | One image as a stack with sizes. Its containers show a thin writable layer on top. Shared layers are drawn once. | 2, 3, 5 |
| **Build** | Dockerfile lines on the left, resulting layers on the right, cache marks between them. One column per stage. | 4 |
| **Storage** | Containers above; volumes, bind-mounted folders and tmpfs below | 5 |
| **Network** | Networks as horizontal rails, containers plugged in with their IP addresses, host ports on the left edge | 6 |
| **Registry** | Local images, repositories and tags, with shared layers | 7 |
| **Compose** | The Compose file on the left, services on the right, joined by dependency lines | 8 |
| **Kernel** | One Linux kernel at the bottom, processes above it, namespaces as boxes, cgroup limits as gauges | 1, 9 |
| **Swarm** | Three machines with service tasks spread over them | 9 |

**Choosing a scene.** A lesson sets the starting scene in its header. The view does not switch by itself while a student is watching, unless a step can only be seen in another scene; then the tab for that scene shows a dot.

### Layout rules

- Positions depend only on the machine's content, not on the order of drawing. The same machine always looks the same.
- An object keeps its place when others come and go. New containers take the first free slot. Freed slots stay empty until reused.
- Slot order is by creation time.
- With more than 12 containers, the rest collapse into "+4 more", which opens a list.
- Labels never overlap. Long names are cut in the middle, with the full name in the inspector.

## 6. Playback controls

| Control | Key | Action |
|---|---|---|
| Pause, continue | Space, when the view has focus | |
| Previous step, next step | Left, Right | Previous only looks back. It does not undo. |
| Replay | R | Plays the last command again, from its saved snapshots |
| Speed | 1, 2, 3, 0 | 0.5x, 1x, 2x, instant |
| Step mode | S | Waits after each step |

The narration line has room for two lines of text, so the layout never jumps. While looking back, a clear bar reads "Viewing step 3 of 7" with a button "Back to now".

## 7. Accessibility

- The SVG has `role="img"` and an accessible name from `summary`. Next to it, a visually hidden list repeats every object and its status.
- Narration is in an `aria-live="polite"` area. At 2x and instant speed only the last sentence is announced.
- Objects can be reached with Tab and opened with Enter to show the inspector.
- **Reduced motion:** `travel` becomes two short highlights, sender then receiver. `appear` and `disappear` become instant. `fill` jumps to full. Durations stay the same so there is time to read. The setting follows the system unless the student changes it.
- Nothing flashes more than three times per second.

## 8. Performance

- Animate only `transform` and `opacity`. Outline drawing uses `pathLength` and is limited to one object at a time.
- Each node component is wrapped in `React.memo` and receives plain values.
- Travelling shapes live in one top layer and are removed when done.
- If the tab is hidden, finish the current step at once and pause.
