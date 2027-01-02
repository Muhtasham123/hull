import { formatCurlHelp } from '../commands/host/curl-help';
import { planContainerCurl } from '../commands/in-container/container-curl';
import { planIp } from '../commands/in-container/ip';
import { planIputilsPing } from '../commands/in-container/iputils-ping';
import type { EngineData } from './engine-data';

export const NETWORK_TOOLS: EngineData['network-tools'] = {
  ip: planIp,
  curl: planContainerCurl,
  iputilsPing: planIputilsPing,
  formatCurlHelp,
};
