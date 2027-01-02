# 09. Animation specification

How a machine event becomes something a student can see and understand.

## 1. Principles

1. **Every motion teaches one fact.** If nobody can say what a motion explains, delete it.
2. **Same event, same motion, everywhere.** A layer download looks the same in every lesson.
3. **One thing at a time.** At most three objects move at once, and only when they really happen in parallel.
4. **Words go with the picture.** The narration line under the view says what the current step does.
5. **It must work standing still.** Pausing at any step leaves a correct, readable picture.

## 2. From event to picture

1. `buildScene(machine, scene, focus)` turns the machine into nodes and lines with positions. `focus` has what the machine does not know: the slot of each object, the image that the Layers scene shows, and an image that is still coming in.
2. `cuesForEvent(event, machine)` turns an event into motions. The machine is needed because some events name only a container, and the motion is about its image or its network.
3. The view draws the scene **after** the step. What is new waits for its `appear`, and what has left is drawn until its `disappear` is over, so the student sees the picture change from **before** to **after**.
4. `scheduleStep` puts the motions of one step in order. The next step starts when the step's duration is over and everything has arrived.

Both functions are pure, live outside React and have unit tests.

```ts title="src/features/visualizer/visualizer-types.ts"
/** The scenes that are built. A later phase adds its scene here. */
export type SceneId = 'overview' | 'network' | 'layers' | 'kernel';

export type NodeKind =
  | 'client'
  | 'daemon'
  | 'image'
  | 'layer'
  | 'container'
  | 'network'
  | 'door'
  | 'port'
  | 'volume'
  | 'host-folder'
  | 'registry'
  | 'internet'
  | 'process'
  | 'memory'
  | 'kernel'
  | 'cluster-node';

/** The color of the status strip. The word next to it says the same. */
export type StatusTone = 'active' | 'idle' | 'error';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SceneNode extends Box {
  /** Stays the same for the life of the object, for example "container:5e2c...". */
  id: string;
  kind: NodeKind;
  /** The full name. The drawing cuts it when it does not fit. */
  label: string;
  /** A second fact, such as the tag of an image or the size of a layer. */
  detail: string | null;
  /** Status in words, such as "running" or "exited (1)". Null when there is none. */
  status: string | null;
  tone: StatusTone | null;
  /** How many plates an image is drawn with, one per layer. Null for other kinds. */
  layerCount: number | null;
  /** How much of a bar is full, from 0 to 1. Null for other kinds. */
  fullShare: number | null;
  parentId: string | null;
}

export interface SceneEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  kind: 'api' | 'network' | 'mount' | 'uses-image' | 'shares-layer' | 'depends-on';
  label: string | null;
}

/** "+4 more": the objects that have no place of their own. It opens a list of them. */
export interface MoreMarker extends Box {
  id: string;
  label: string;
  hiddenNodes: readonly HiddenNode[];
}

export interface HiddenNode {
  id: string;
  label: string;
  status: string | null;
}

export interface SceneGraph {
  sceneId: SceneId;
  width: number;
  height: number;
  nodes: readonly SceneNode[];
  edges: readonly SceneEdge[];
  markers: readonly MoreMarker[];
  /** Read by screen readers, for example "2 containers running, 3 images". */
  summary: string;
}

export type TravelPayload = 'request' | 'layer' | 'packet' | 'signal' | 'file';
export type HighlightTone = 'accent' | 'error' | 'success';

/** The six motions. A seventh needs a note in docs/14-decisions.md. */
export type AnimationCue =
  /** A new object, or a new line between two objects, is drawn in place. */
  | { kind: 'appear'; nodeId: string }
  /** An object or a line leaves. */
  | { kind: 'disappear'; nodeId: string }
  /** Something small moves along the line between two objects. */
  | {
      kind: 'travel';
      fromNodeId: string;
      toNodeId: string;
      /** What it passes on the way, for a scene that draws it: a door, then a port. */
      throughNodeIds?: readonly string[];
      payload: TravelPayload;
      label: string | null;
      /** False when it is lost on the way: it stops halfway and turns into a cross. */
      arrives: boolean;
    }
  /** An object is outlined to draw attention to it. */
  | { kind: 'highlight'; nodeId: string; tone: HighlightTone }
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
| `highlight` | The outline becomes twice as thick in the tone's color, then returns | 600 ms | Linear |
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
| `trace.build-planned` | None: the Build scene shows the lines of the Dockerfile |
| `trace.build-step` | `highlight` the instruction. New: `fill` its layer until the step ends. Cached: `highlight` both with tone `success`, and no movement. This contrast is the lesson. |
| `trace.build-failed` | `highlight` the line, tone `error` |
| `trace.editor-opened` | None |
| `trace.namespaces-created` | `highlight` container. The full Kernel scene (phase 9): one box per namespace appears |
| `trace.cgroup-created` | None. The memory bar appears with the container. The full Kernel scene (phase 9): a gauge for the CPU appears |
| `trace.filesystem-mounted` | `highlight` image, then container |
| `trace.process-signal` | `travel` signal, daemon to container, labelled SIGTERM or SIGKILL |
| `trace.port-conflict` | `highlight` the container that holds the port, tone `error`. In the Network scene also its door |
| `trace.dns-lookup` | `travel` request to the network rail and back, labelled with the answer or "no such name" |
| `trace.packet` | `travel` packet. Blocked traffic uses `arrives: false`. In the Network scene it goes through the door of the published port. A request to a port that nobody published stops at the wall; no other scene shows that one |
| `image.added`, `container.created`, `volume.created`, `network.created` | `appear` |
| `image.removed`, `container.removed`, `volume.removed`, `network.removed` | `disappear` |
| `image.tagged`, `image.untagged`, `container.renamed`, `container.updated` | `highlight` |
| `container.start-failed` | `highlight` the container with tone `error`. It never ran, so nothing starts or stops. None after a port conflict, where the container that has the port is the one to look at |
| `container.started`, `paused`, `unpaused`, `exited`, `restarting`, `health-changed` | `change-status`. A non-zero exit also gives `highlight` with tone `error`. With `started`, the line of a published port appears: the port opens together with the process. In the Network scene the doors, their lines and the ports inside appear with `started` and disappear with `exited`. In the Kernel scene the processes appear with `started`, and the main process disappears with `exited` |
| `network.connected`, `network.disconnected` | The plug line appears or disappears |
| `container.programs-started` | Kernel scene: the process appears, unless it ends by itself. Elsewhere none |
| `container.memory-exhausted` | Kernel scene: `fill` the memory bar, and `highlight` it with tone `error`. Elsewhere none |
| `container.round-planned` | None. An endless loop looks the same in every round |
| `container.logged`, `packages-changed` | None. The shell says it, or it happens inside a container |
| `*.file-written`, `*.file-deleted` | Storage scene: `highlight` the place that received the file |
| `registry.*` | `highlight` registry |
| `build-cache.*`, `session.*`, `host.*` | None, except a container shell opening gives `highlight`, and its process appears in the Kernel scene |

## 5. Scenes

All scenes use a drawing area of 1200 by 720 units that scales to the panel.

| Scene | Shows | Used in modules |
|---|---|---|
| **Overview** | Client on the left. The Docker host in the middle: daemon, images, containers, networks and volumes. Registry on the right. | 1 to 3, playground |
| **Layers** | One image as a stack with sizes, and with all of its names. Its containers show a thin writable layer on top. The other images are at the right. | 2, 3, 5 |
| **Build** | Dockerfile lines on the left, and beside each one the layer it makes, marked `CACHED` or new. One column per stage. | 4 |
| **Storage** | Containers above; volumes, bind-mounted folders and tmpfs below | 5 |
| **Network** | Networks as horizontal rails, containers plugged in with their IP addresses, host ports on the left edge | 3, 6 |
| **Registry** | Local images, repositories and tags, with shared layers | 7 |
| **Compose** | The Compose file on the left, services on the right, joined by dependency lines | 8 |
| **Kernel** | One Linux kernel at the bottom, processes above it, namespaces as boxes, cgroup limits as gauges | 1, 9 |
| **Swarm** | Three machines with service tasks spread over them | 9 |

**Choosing a scene.** A lesson sets the starting scene in its header. The view does not switch by itself while a student is watching, unless a step can only be seen in another scene; then the tab for that scene shows a dot. Only scenes that are built have a tab.

### The Layers scene

- One image fills the frame: the one the last command was about, or the one the student selects. Its layers lie on each other, the oldest at the bottom. The title lists every name the image has, and `<untagged>` when it has none, which is what `docker images -a` prints.
- Up to three containers of the image stand above it, each on a thin writable layer. More collapse into "+2 more".
- The other images are at the right, each in the place it has in the Overview. The place of the image in the frame stays empty. More than four images collapse.
- A layer that another image has too says "shared", and a line leads from the lowest layer to each image that has it. Images share layers from the bottom up, so one line is enough for each.
- During a pull each layer lies at its final height from the start. A layer that is on the computer already says "already here" and keeps its line. The order comes from the `image.added` event at the end of the plan.

### The Build scene

- The lines stand under each other in the order of the file, without comments. Beside a line that makes a layer stands the layer: `CACHED`, or `new layer` with its size. `FROM` brings the layers of the base image. A line that only changes settings, such as `CMD`, says "no layer".
- A cached layer is nearly empty and nothing moves. A new one fills from left to right while its step runs, and is strong in color after. The words say the same, so the difference is there without color and with reduced motion.
- A line that stops the build says `FAILED`, and the lines after it "not done". A file that Docker cannot read shows its lines too, with the mark on the wrong one.
- One column for each stage, up to three. The last stages that are used come first, and the rest collapse. A stage that the result does not use says "not used". In narrow columns the plates say less, and the inspector has the rest.
- More than 15 lines collapse into "+4 lines". The line that is worked on, or that failed, is always in the picture.
- The machine has no record of a build. The picture comes from the events of the steps (`scenes/build-progress.ts`) and stays until the next build, also while other commands run. After a reload it is empty until the next build.

### The Network scene, simple version

Phase 4 draws the part that module 3 needs: how a request gets from this computer into a container. Phase 6 adds the rest.

- At the left is this computer, with the shell. Its right side is a wall. A published port is a door in that wall with the number of the computer on it, and a line leads from it to a port inside the container.
- In the middle are places for four containers. A container is a box with its name, its status and its IP address. Inside are the ports its program waits on, marked "open", and the published ones that nothing waits on, marked "closed". One that does not run says "no address" and has no ports.
- At the right is the default network, `bridge`, as an upright block that the containers are plugged into.
- A `curl` goes from the shell through the door to the port inside, and the answer comes back the same way. Where nothing waits inside, the refusal comes back. Without a published port the request stops at the wall.
- The words of a packet stand over the shell and are cut to 13 letters.

It leaves out:

- Every network besides `bridge`. A container that is in another one has no line here.
- That the containers run on this computer too. They are drawn beside it, because the picture is about what can be reached from outside them.
- Other computers, which can use a published port as well. The inspector says for each door who can.
- The bridge in the way of a packet. Real traffic to a container goes over that network; here it goes straight through the door.
- More than two doors, or two ports inside, for each container. More doors collapse into "+2 more".

### The Kernel scene, simple version

Phase 4 draws the part that module 1 needs. The memory bar moved forward from phase 9 to phase 4, because a lesson of module 3 is about it. Phase 9 adds a box per namespace and a gauge for the CPU.

- One wide kernel at the bottom, with its release. It is drawn once, because there is only one.
- At the left, under "No container", two processes of the computer itself: `bash` and `dockerd`. A real computer has many more. They have no box around them.
- At the right, places for four containers. A container is a box with its name and status, and its processes inside. More than four processes, or containers, collapse into "+2 more".
- A container that does not run keeps its box and says "no process": Docker still knows it, but the kernel runs nothing for it.
- A container with a memory limit has a **memory bar** in the last row of its box, so three rows are left for its processes. The bar is filled as far as the memory is used, and says so: `3.3MiB / 64MiB`.
- When the limit is reached, the bar fills (the motion `fill`), then it says `full / 64MiB`, the process goes, and the box says `exited (137)`. The words are there also without color, and with reduced motion the bar is full at once. A container that was killed by hand has an empty bar: 137 alone does not mean that the memory was full.
- While a program fills the memory, the bar says "filling up": the simulator does not know how much is used at each moment.
- A program that ends by itself, such as one of `docker exec -d`, is left out, because a picture has no clock.

### Layout rules

- Positions depend only on the machine's content, not on the order of drawing. The same machine always looks the same.
- An object keeps its place when others come and go. New containers take the first free slot. Freed slots stay empty until reused.
- The two rules above need the slots as an input of `buildScene`: a machine alone does not say which slots were freed. `SlotHistory` keeps the slots of each snapshot, so looking back shows every object where it was. The same machine with the same slots always gives the same picture. After a reload the slots are given out again by creation time.
- Slot order is by creation time.
- With more than 12 containers, the rest collapse into "+4 more", which opens a list.
- In a low room the picture scrolls. When a step changes something outside the visible part, the picture moves up or down as little as needed to show it. What is too tall to fit shows from its top. It never moves sideways by itself.
- Labels never overlap. Long names are cut in the middle, with the full name in the inspector.

## 6. Playback controls

| Control | Key | Action |
|---|---|---|
| Pause, continue | Space | On a focused button of the controls, the space presses that button, as everywhere |
| Previous step, next step | Left, Right | Previous only looks back. It does not undo. |
| Replay | R | Plays the last command again, from its saved snapshots. Not at instant speed |
| Speed | 1, 2, 3, 0 | 0.5x, 1x, 2x, instant |
| Step mode | S | Waits after each step |

The keys work only while the focus is in the view, never while the student types in the shell.

The narration line has room for two lines of text, four on a phone, so the layout never jumps. While looking back, a clear bar reads "Viewing step 3 of 7" with a button "Back to now".

## 7. Accessibility

- The SVG has `role="img"` and an accessible name from `summary`. Next to it, a list repeats every object and its status in words. Its entries are transparent buttons that lie over the objects, so the pointer, the keyboard and a screen reader all use the same ones.
- Narration is in an `aria-live="polite"` area. At 2x and instant speed only the last sentence is announced.
- Objects can be reached with Tab and opened with Enter to show the inspector.
- **Reduced motion:** `travel` becomes two short highlights, sender then receiver. A highlight is a still outline that does not fade. `appear` and `disappear` become instant. `fill` jumps to full. Durations stay the same so there is time to read. The setting follows the system unless the student changes it in the settings.
- Nothing flashes more than three times per second.

## 8. Performance

- Animate only `transform` and `opacity`. Outline drawing uses `pathLength` and is limited to one object at a time.
- Each node component is wrapped in `React.memo` and receives plain values.
- Travelling shapes live in one top layer and are removed when done.
- If the tab is hidden, finish the current step at once and pause.
