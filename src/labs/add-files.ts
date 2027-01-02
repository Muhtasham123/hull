import { applyEvents, listExpressFiles, planFileSave } from '@/engine';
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

/** What "npm install" of Express leaves in a folder of the student: node_modules. */
export function addExpressPackages(machine: Machine, nowMs: number, folder: string): Machine {
  const owner = { owner: 'student', group: 'student', modifiedAtMs: nowMs };
  return applyEvents(
    machine,
    listExpressFiles(`${HOME}/${folder}/node_modules`, owner).map(([path, entry]) => ({
      type: 'host.file-written',
      path,
      entry,
    })),
  );
}
