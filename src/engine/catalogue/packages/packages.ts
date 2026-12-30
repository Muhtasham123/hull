import { catalogueNameOf } from '../catalogue';
import type { Container, SimulatedPackage } from '../../types/machine';
import { APK_IMAGES } from './apk-images';
import { APT_NGINX } from './apt-nginx';
import { APT_POSTGRES } from './apt-postgres';
import { APT_REDIS } from './apt-redis';
import { APT_UBUNTU } from './apt-ubuntu';
import { APT_UBUNTU_24_04 } from './apt-ubuntu-24-04';
import { readChangedPaths } from './package-files';
import type { RecordedChange } from './package-files';
import type { ApkImage, AptImage } from './package-image';

const APT_IMAGES: Readonly<Record<string, AptImage>> = {
  'nginx:latest': APT_NGINX,
  'postgres:latest': APT_POSTGRES,
  'redis:latest': APT_REDIS,
  'ubuntu:latest': APT_UBUNTU,
  'ubuntu:24.04': APT_UBUNTU_24_04,
};

export function apkImageOf(container: Container): ApkImage | null {
  return APK_IMAGES[catalogueNameOf(container)] ?? null;
}

export function aptImageOf(container: Container): AptImage | null {
  return APT_IMAGES[catalogueNameOf(container)] ?? null;
}

export function hasInstalled(container: Container, name: SimulatedPackage): boolean {
  return container.packages.installed.includes(name);
}

/** The output of "curl --version" once curl is there. Null where it was not recorded. */
export function curlVersionOf(container: Container): readonly string[] | null {
  return (apkImageOf(container) ?? aptImageOf(container))?.curlVersion ?? null;
}

/**
 * The files "apt-get" or "apk" added and changed in the container. Installing two packages
 * changes the files of each, whatever the order, as the recordings show.
 */
export function packageChanges(container: Container): Map<string, RecordedChange> {
  const { hasLists, installed } = container.packages;
  const changes = new Map<string, RecordedChange>();
  const image = apkImageOf(container) ?? aptImageOf(container);
  if (image === null) {
    return changes;
  }
  const trees = hasLists ? [image.listFiles] : [];
  for (const name of installed) {
    trees.push(...filesOf(image, name));
  }
  for (const tree of trees) {
    for (const [path, change] of readChangedPaths(tree)) {
      changes.set(path, change);
    }
  }
  return changes;
}

function filesOf(image: ApkImage | AptImage, name: SimulatedPackage): readonly string[] {
  if ('summary' in image) {
    return [image.installFiles];
  }
  return image.installFiles[name] ?? [];
}
