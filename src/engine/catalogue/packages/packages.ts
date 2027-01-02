import { needEngineData } from '../../data/engine-data';
import { catalogueNameOf } from '../catalogue';
import type { Container, PackageState, SimulatedPackage } from '../../types/machine';
import { readChangedPaths } from './package-files';
import type { RecordedChange } from './package-files';
import type { ApkImage, AptImage } from './package-image';

export function apkImageOf(container: Container): ApkImage | null {
  return needEngineData('packages').apk[catalogueNameOf(container)] ?? null;
}

export function aptImageOf(container: Container): AptImage | null {
  return needEngineData('packages').apt[catalogueNameOf(container)] ?? null;
}

export function hasInstalled(container: Container, name: SimulatedPackage): boolean {
  return packagesIn(container).installed.includes(name);
}

/** What was installed while the image was built, and in the container itself. */
export function packagesIn({ packages, built }: Container): PackageState {
  if (built === null) {
    return packages;
  }
  return {
    hasLists: packages.hasLists || built.packages.hasLists,
    installed: [...new Set([...built.packages.installed, ...packages.installed])],
  };
}

/** The output of "curl --version" once curl is there. Null where it was not recorded. */
export function curlVersionOf(container: Container): readonly string[] | null {
  return (apkImageOf(container) ?? aptImageOf(container))?.curlVersion ?? null;
}

/**
 * The files "apt-get" or "apk" added and changed in the container. Installing two packages
 * changes the files of each, whatever the order, as the recordings show.
 */
export function packageChanges(
  container: Container,
  { hasLists, installed }: PackageState = container.packages,
): Map<string, RecordedChange> {
  const changes = new Map<string, RecordedChange>();
  if (!hasLists && installed.length === 0) {
    return changes;
  }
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
