import type { PublishedPort } from '@/engine';

/*
 * The names of objects and lines in a scene. The scene, the motions and the inspector all
 * use these, so a motion always finds the object it is about.
 */

export const CLIENT_ID = 'client';
export const DAEMON_ID = 'daemon';
export const INTERNET_ID = 'internet';
export const KERNEL_ID = 'kernel';
/** Two of the many processes of the computer that are in no container. */
export const SHELL_PROCESS_ID = 'process:bash';
export const DAEMON_PROCESS_ID = 'process:dockerd';

export function containerNodeId(containerId: string): string {
  return `container:${containerId}`;
}

export function imageNodeId(imageId: string): string {
  return `image:${imageId}`;
}

export function layerNodeId(digest: string): string {
  return `layer:${digest}`;
}

/** A line of a Dockerfile, by its number. */
export function instructionNodeId(line: number): string {
  return `instruction:${String(line)}`;
}

/** The layers that a FROM line brings. */
export function baseNodeId(line: number): string {
  return `base:${String(line)}`;
}

export function stageNodeId(index: number): string {
  return `stage:${String(index)}`;
}

/** A process of a container, by its number inside the container. */
export function processNodeId(containerId: string, pid: number): string {
  return `process:${containerId}:${String(pid)}`;
}

/** The bar with the memory a container uses and may use. */
export function memoryNodeId(containerId: string): string {
  return `memory:${containerId}`;
}

/** The container's own layer on top of the image. */
export function writableLayerNodeId(containerId: string): string {
  return `writable-layer:${containerId}`;
}

export function networkNodeId(networkId: string): string {
  return `network:${networkId}`;
}

export function volumeNodeId(volumeName: string): string {
  return `volume:${volumeName}`;
}

export function registryNodeId(host: string): string {
  return `registry:${host}`;
}

/** The line that plugs a container into a network. */
export function plugEdgeId(containerId: string, networkId: string): string {
  return `plug:${containerId}:${networkId}`;
}

/** The line from the student's computer to a container with a published port. */
export function portEdgeId(containerId: string): string {
  return `port:${containerId}`;
}

/** A published port in the Network scene: a door in the wall of the student's computer. */
export function doorNodeId(containerId: string, port: PublishedPort): string {
  return `door:${nameOfPort(containerId, port)}`;
}

/** The line from a door to the port inside the container. */
export function doorEdgeId(containerId: string, port: PublishedPort): string {
  return `door-line:${nameOfPort(containerId, port)}`;
}

/** A port inside a container, published or not. */
export function insidePortNodeId(containerId: string, port: number): string {
  return `inside-port:${containerId}:${String(port)}`;
}

function nameOfPort(containerId: string, port: PublishedPort): string {
  return `${containerId}:${port.hostIp}:${String(port.hostPort)}/${port.protocol}`;
}
