import { applyEvents, planFileSave } from '@/engine';
import type { Machine } from '@/engine';

const HOME = '/home/student';

/**
 * Writes files of the student before the lab starts, by their path in the home folder, such as
 * "app/server.js". The folders have to be there.
 */
export function addFiles(
  machine: Machine,
  nowMs: number,
  files: Readonly<Record<string, readonly string[]>>,
): Machine {
  return Object.entries(files).reduce((current, [path, lines]) => {
    const save = planFileSave(current, `${HOME}/${path}`, `${lines.join('\n')}\n`, nowMs);
    if (save.kind === 'failed') {
      throw new Error(save.message);
    }
    return applyEvents(current, save.events);
  }, machine);
}
