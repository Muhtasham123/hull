import { provideEngineData } from './engine-data';
import { HELP_TEXTS } from './help-texts.data';
import { IMAGE_DATA as NGINX_ALPINE } from './nginx-alpine.data';
import { IMAGE_DATA as NGINX_LATEST } from './nginx-latest.data';
import { IMAGE_DATA as POSTGRES_17_ALPINE } from './postgres-17-alpine.data';
import { IMAGE_DATA as POSTGRES_LATEST } from './postgres-latest.data';
import { IMAGE_DATA as REDIS_ALPINE } from './redis-alpine.data';
import { IMAGE_DATA as REDIS_LATEST } from './redis-latest.data';
import { IMAGE_DATA as UBUNTU_LATEST } from './ubuntu-latest.data';
import { NGINX_CONFIG_DATA } from './nginx-config.data';
import { PACKAGE_DATA } from './packages.data';

/**
 * Provides everything at once, for tests and for the build of the site. Code that runs in the
 * browser must not import this file, because it would bring all data into every page.
 */
export function provideAllEngineData(): void {
  provideEngineData('help-texts', HELP_TEXTS);
  provideEngineData('nginx-config', NGINX_CONFIG_DATA);
  provideEngineData('packages', PACKAGE_DATA);
  provideEngineData('nginx-alpine', NGINX_ALPINE);
  provideEngineData('nginx-latest', NGINX_LATEST);
  provideEngineData('postgres-17-alpine', POSTGRES_17_ALPINE);
  provideEngineData('postgres-latest', POSTGRES_LATEST);
  provideEngineData('redis-alpine', REDIS_ALPINE);
  provideEngineData('redis-latest', REDIS_LATEST);
  provideEngineData('ubuntu-latest', UBUNTU_LATEST);
}
