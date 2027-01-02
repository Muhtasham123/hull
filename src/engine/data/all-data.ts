import { APP_PROGRAMS_DATA } from './app-programs.data';
import { BUILD_DATA } from './build.data';
import { DISK_COMMANDS } from './disk-commands.data';
import { HISTORY_DATA } from './history.data';
import { INSPECT_DATA } from './inspect.data';
import { LIVE_SCREENS } from './live-screens.data';
import { NETWORK_TOOLS } from './network-tools.data';
import { OTHER_COMMANDS } from './other-commands.data';
import { provideEngineData } from './engine-data';
import { IMAGE_DATA as NODE_24_ALPINE } from './node-24-alpine.data';
import { IMAGE_DATA as NODE_24_SLIM } from './node-24-slim.data';
import { IMAGE_DATA as PYTHON_3_14_SLIM } from './python-3-14-slim.data';
import { IMAGE_DATA as GOLANG_1_27_ALPINE } from './golang-1-27-alpine.data';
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
  provideEngineData('app-programs', APP_PROGRAMS_DATA);
  provideEngineData('build', BUILD_DATA);
  provideEngineData('disk-commands', DISK_COMMANDS);
  provideEngineData('help-texts', HELP_TEXTS);
  provideEngineData('history', HISTORY_DATA);
  provideEngineData('inspect', INSPECT_DATA);
  provideEngineData('live-screens', LIVE_SCREENS);
  provideEngineData('network-tools', NETWORK_TOOLS);
  provideEngineData('other-commands', OTHER_COMMANDS);
  provideEngineData('nginx-config', NGINX_CONFIG_DATA);
  provideEngineData('packages', PACKAGE_DATA);
  provideEngineData('node-24-alpine', NODE_24_ALPINE);
  provideEngineData('node-24-slim', NODE_24_SLIM);
  provideEngineData('python-3-14-slim', PYTHON_3_14_SLIM);
  provideEngineData('golang-1-27-alpine', GOLANG_1_27_ALPINE);
  provideEngineData('nginx-alpine', NGINX_ALPINE);
  provideEngineData('nginx-latest', NGINX_LATEST);
  provideEngineData('postgres-17-alpine', POSTGRES_17_ALPINE);
  provideEngineData('postgres-latest', POSTGRES_LATEST);
  provideEngineData('redis-alpine', REDIS_ALPINE);
  provideEngineData('redis-latest', REDIS_LATEST);
  provideEngineData('ubuntu-latest', UBUNTU_LATEST);
}
