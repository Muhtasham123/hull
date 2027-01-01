import { z } from 'astro/zod';
import { assertMachineIsValid } from '@/engine';
import type { Machine } from '@/engine';
import { listSavedKeys, loadSaved, removeSaved, save } from '@/lib/storage';
import type { SavedFormat } from '@/lib/storage';
import { machineSchema } from './machine-schema';

/*
 * The machine of each lab, so that a reload goes on where the student was
 * (08-simulator-spec.md, section 12).
 */

export interface SavedLab {
  machine: Machine;
  commandHistory: string[];
  /** The simulated time of the machine. It can be a little ahead of the real time. */
  savedAtMs: number;
}

/** Machines are large and the browser gives a site little room, so old ones are dropped. */
const KEPT_LABS = 5;
const KEY_START = 'lab:';

/** Raise the version when the shape of Machine changes. Old copies are then dropped. */
const FORMAT: SavedFormat<SavedLab> = {
  version: 2,
  schema: z.object({
    machine: machineSchema.refine(isValid),
    commandHistory: z.array(z.string()),
    savedAtMs: z.number(),
  }),
};

/** The saved lab, or null when there is none that can be used. */
export function loadSavedLab(labId: string): SavedLab | null {
  const result = loadSaved(KEY_START + labId, FORMAT);
  return result.kind === 'loaded' ? result.data : null;
}

export function saveLab(labId: string, lab: SavedLab): void {
  const key = KEY_START + labId;
  dropOldLabs(key);
  save(key, FORMAT, lab);
}

export function forgetSavedLab(labId: string): void {
  removeSaved(KEY_START + labId);
}

/** Makes room for one more lab, unless it has its place already. */
function dropOldLabs(newKey: string): void {
  const keys = listSavedKeys(KEY_START);
  if (keys.includes(newKey) || keys.length < KEPT_LABS) {
    return;
  }
  const byAge = keys
    .map((key) => ({ key, savedAtMs: readSavedAtMs(key) }))
    .sort((first, second) => second.savedAtMs - first.savedAtMs);
  for (const { key } of byAge.slice(KEPT_LABS - 1)) {
    removeSaved(key);
  }
}

/** A lab that cannot be read counts as the oldest one. */
function readSavedAtMs(key: string): number {
  const result = loadSaved(key, FORMAT);
  return result.kind === 'loaded' ? result.data.savedAtMs : 0;
}

function isValid(machine: Machine): boolean {
  try {
    assertMachineIsValid(machine);
    return true;
  } catch {
    return false;
  }
}
