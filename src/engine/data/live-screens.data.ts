import { drawStatsFrame, planStats } from '../commands/docker/container/plan-stats';
import { drawTopFrame, planTopProgram } from '../commands/in-container/top';
import type { EngineData } from './engine-data';

export const LIVE_SCREENS: EngineData['live-screens'] = {
  planStats,
  drawStatsFrame,
  planTopProgram,
  drawTopFrame,
};
