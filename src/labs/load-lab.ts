import type { LabDefinition } from './lab-types';

/*
 * Finds a lab by its ID. Each lab is a file of its own that the browser loads when a
 * lesson needs it, so a lesson never brings the labs of the others.
 */

/** Every lab file exports its definition as "lab". */
const LAB_FILES = import.meta.glob<LabDefinition>('./*/*.lab.ts', { import: 'lab' });

/** Turns "./03-containers/port-publishing.lab.ts" into "containers/port-publishing". */
export function readLabId(path: string): string {
  return path.replace(/^\.\/(\d+-)?/, '').replace(/\.lab\.ts$/, '');
}

export function listLabIds(): string[] {
  return Object.keys(LAB_FILES).map(readLabId);
}

/** Throws when there is no such lab. The build has already checked the lessons. */
export async function loadLab(labId: string): Promise<LabDefinition> {
  const load = Object.entries(LAB_FILES).find(([path]) => readLabId(path) === labId)?.[1];
  if (load === undefined) {
    throw new Error(`There is no lab "${labId}".`);
  }
  return load();
}
