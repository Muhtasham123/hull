import { readNginxConfig } from '../behaviours/nginx-config';
import type { EngineData } from './engine-data';

/** The list of everything nginx understands is long, and most lessons never change a setting. */
export const NGINX_CONFIG_DATA: EngineData['nginx-config'] = { readNginxConfig };
