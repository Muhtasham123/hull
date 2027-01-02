import { planCommit } from '../build/commit-image';
import { planLoad, planSave } from '../build/image-archive';
import { planBuild } from '../build/plan-build';
import type { EngineData } from './engine-data';

/** Everything that only "docker build", "commit", "save" and "load" need. */
export const BUILD_DATA: EngineData['build'] = {
  plan: planBuild,
  commit: planCommit,
  save: planSave,
  load: planLoad,
};
