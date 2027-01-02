import { planCp } from '../commands/docker/container/plan-cp';
import { planPort } from '../commands/docker/container/plan-port';
import { planTop } from '../commands/docker/container/plan-top';
import { planUpdate } from '../commands/docker/container/plan-update';
import { planInfo } from '../commands/docker/system/plan-info';
import { formatBashHelp } from '../commands/host/bash-help';
import type { EngineData } from './engine-data';

export const OTHER_COMMANDS: EngineData['other-commands'] = {
  cp: planCp,
  update: planUpdate,
  info: planInfo,
  port: planPort,
  top: planTop,
  formatBashHelp,
};
