import { CATALOGUE_INDEX } from '../catalogue/catalogue-index';
import type { Machine } from '../types/machine';
import type { EngineDataName } from './engine-data';

/**
 * What must be loaded before a machine from an earlier visit is shown. The machine view and
 * the clock read the images of a machine without planning a command, so they cannot wait.
 */
export function findDataOfMachine(machine: Machine): EngineDataName[] {
  const usedIds = new Set([
    ...Object.keys(machine.images),
    ...Object.values(machine.containers).map(({ imageId }) => imageId),
  ]);
  const imageData = CATALOGUE_INDEX.filter(({ imageId }) => usedIds.has(imageId)).flatMap(
    ({ dataName }) => (dataName === null ? [] : [dataName]),
  );
  const hasPackages = Object.values(machine.containers).some(
    ({ packages }) => packages.hasLists || packages.installed.length > 0,
  );
  return [...imageData, ...(hasPackages ? (['packages'] as const) : [])];
}
