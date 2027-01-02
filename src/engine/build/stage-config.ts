import type { Image, ImageConfig } from '../types/machine';
import { catalogueInspectOf } from './base-image';

/** The settings of an image while its stage is read. */
export interface StageConfig extends ImageConfig {
  stopSignal: string;
  /** Empty until SHELL sets it. */
  shell: string[];
}

export const DEFAULT_SHELL = ['/bin/sh', '-c'];

/** What an image made "FROM scratch" starts with. */
export const SCRATCH_CONFIG: StageConfig = {
  env: { PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' },
  entrypoint: [],
  cmd: [],
  workingDir: '/',
  user: '',
  exposedPorts: [],
  volumePaths: [],
  labels: {},
  healthcheck: null,
  stopSignal: '',
  shell: [],
};

export function configOfImage(image: Image): StageConfig {
  const stopSignal = image.built?.stopSignal ?? catalogueInspectOf(image)?.stopSignal ?? '';
  return { ...image.config, stopSignal, shell: image.built?.shell ?? [] };
}
