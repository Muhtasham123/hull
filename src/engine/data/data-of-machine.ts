import { baseImageIdOf } from '../catalogue/catalogue';
import { CATALOGUE_INDEX } from '../catalogue/catalogue-index';
import { packagesIn } from '../catalogue/packages/packages';
import type { Machine } from '../types/machine';
import type { EngineDataName } from './engine-data';

/**
 * What must be loaded before a machine from an earlier visit is shown. The machine view and
 * the clock read the images of a machine without planning a command, so they cannot wait.
 */
export function findDataOfMachine(machine: Machine): EngineDataName[] {
  const usedIds = new Set([
    ...Object.values(machine.images).map(baseImageIdOf),
    ...Object.values(machine.containers).map(baseImageIdOf),
  ]);
  const imageData = CATALOGUE_INDEX.filter(({ imageId }) => usedIds.has(imageId)).flatMap(
    ({ dataName }) => (dataName === null ? [] : [dataName]),
  );
  const hasPackages = Object.values(machine.containers).some((container) => {
    const { hasLists, installed } = packagesIn(container);
    return hasLists || installed.length > 0;
  });
  const hasServer = Object.values(machine.containers).some(({ server }) => server !== null);
  return [
    ...imageData,
    ...(hasPackages ? (['packages'] as const) : []),
    ...(hasServer ? (['app-programs'] as const) : []),
  ];
}
