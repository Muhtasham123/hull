import {
  planContainerInspect,
  planImageInspect,
  planInspect,
} from '../commands/docker/plan-inspect';
import type { EngineData } from './engine-data';

export const INSPECT_DATA: EngineData['inspect'] = {
  planInspect,
  planContainerInspect,
  planImageInspect,
};
