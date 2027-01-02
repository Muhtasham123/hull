import type { SceneId } from '../visualizer-types';
import type { Scene } from './draw-scene';

/*
 * A scene is loaded when a page opens with it or when its tab is pressed, because a lesson
 * page has a budget for JavaScript (03-architecture.md, section 10). The size check knows
 * the files by the end of their name, "-scene".
 */

const SCENE_LOADERS: Readonly<Record<SceneId, () => Promise<Scene>>> = {
  overview: async () => (await import('./overview-scene')).OVERVIEW_SCENE,
  network: async () => (await import('./network-scene')).NETWORK_SCENE,
  build: async () => (await import('./build-scene')).BUILD_SCENE,
  layers: async () => (await import('./layers-scene')).LAYERS_SCENE,
  kernel: async () => (await import('./kernel-scene')).KERNEL_SCENE,
};

export function loadScene(sceneId: SceneId): Promise<Scene> {
  return SCENE_LOADERS[sceneId]();
}
