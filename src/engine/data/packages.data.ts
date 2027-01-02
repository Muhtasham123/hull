import { APK_IMAGES } from '../catalogue/packages/apk-images';
import { APT_NGINX } from '../catalogue/packages/apt-nginx';
import { APT_POSTGRES } from '../catalogue/packages/apt-postgres';
import { APT_REDIS } from '../catalogue/packages/apt-redis';
import { APT_UBUNTU } from '../catalogue/packages/apt-ubuntu';
import { APT_UBUNTU_24_04 } from '../catalogue/packages/apt-ubuntu-24-04';
import { planAptGet } from '../commands/in-container/apt-get';
import type { EngineData } from './engine-data';

export const PACKAGE_DATA: EngineData['packages'] = {
  planAptGet,
  apk: APK_IMAGES,
  apt: {
    'nginx:latest': APT_NGINX,
    'postgres:latest': APT_POSTGRES,
    'redis:latest': APT_REDIS,
    'ubuntu:latest': APT_UBUNTU,
    'ubuntu:24.04': APT_UBUNTU_24_04,
  },
};
