import { planBuilderPrune } from '../commands/docker/system/plan-builder-prune';
import { planSystemDf } from '../commands/docker/system/plan-df';
import {
  planContainerPrune,
  planImagePrune,
  planSystemPrune,
} from '../commands/docker/system/plan-prune';
import type { EngineData } from './engine-data';

export const DISK_COMMANDS: EngineData['disk-commands'] = {
  systemDf: planSystemDf,
  containerPrune: planContainerPrune,
  imagePrune: planImagePrune,
  systemPrune: planSystemPrune,
  builderPrune: planBuilderPrune,
};
