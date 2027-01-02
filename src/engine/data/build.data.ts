import { planBuild } from '../build/plan-build';
import type { EngineData } from './engine-data';

/** Everything that only "docker build" needs. */
export const BUILD_DATA: EngineData['build'] = { plan: planBuild };
