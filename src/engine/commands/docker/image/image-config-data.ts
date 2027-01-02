import {
  goMap,
  goSet,
  OMITTED_LIST,
  OMITTED_MAP,
  OMITTED_POINTER,
  OMITTED_TEXT,
} from '../../../format/go-template';
import type { TemplateValue } from '../../../format/go-template';
import type { BuiltImage, Healthcheck, ImageConfig } from '../../../types/machine';

/*
 * "Config" of "docker image inspect". Docker leaves out what the image does not set, though a
 * template can still read it. The order is that of docs/real-output/26-built-images.md.
 */

const NANOSECONDS_PER_MILLISECOND = 1_000_000;

export function imageConfigData(config: ImageConfig, stopSignal: string) {
  const env = Object.entries(config.env).map(([name, value]) => `${name}=${value}`);
  return {
    User: textOrOmitted(config.user),
    ExposedPorts: config.exposedPorts.length === 0 ? OMITTED_MAP : goSet(config.exposedPorts),
    Env: listOrOmitted(env),
    Entrypoint: listOrOmitted(config.entrypoint),
    Cmd: listOrOmitted(config.cmd),
    Volumes: config.volumePaths.length === 0 ? OMITTED_MAP : goSet(config.volumePaths),
    WorkingDir: textOrOmitted(config.workingDir),
    Labels: Object.keys(config.labels).length === 0 ? OMITTED_MAP : goMap(config.labels),
    StopSignal: textOrOmitted(stopSignal),
  };
}

/** "docker commit" keeps the health check and the shell of the image below. */
export function committedConfigData(config: ImageConfig, built: BuiltImage): TemplateValue {
  return {
    ...imageConfigData(config, built.stopSignal),
    Healthcheck: healthcheckData(config.healthcheck),
    Shell: listOrOmitted(built.shell),
  };
}

/** A build adds what only Dockerfiles know: the health check and the shell. */
export function builtConfigData(config: ImageConfig, built: BuiltImage): TemplateValue {
  return {
    ...imageConfigData(config, built.stopSignal),
    ArgsEscaped: true,
    Healthcheck: healthcheckData(config.healthcheck),
    Shell: listOrOmitted(built.shell),
  };
}

/** Docker counts in nanoseconds, and leaves out the times nobody set. */
export function healthcheckData(healthcheck: Healthcheck | null): TemplateValue {
  if (healthcheck === null) {
    return OMITTED_POINTER;
  }
  const { test, intervalMs, timeoutMs, startPeriodMs, retries } = healthcheck;
  const fields = {
    Interval: intervalMs * NANOSECONDS_PER_MILLISECOND,
    Timeout: timeoutMs * NANOSECONDS_PER_MILLISECOND,
    StartPeriod: startPeriodMs * NANOSECONDS_PER_MILLISECOND,
    Retries: retries,
  };
  const given = Object.entries(fields).filter(([, value]) => value !== 0);
  return { Test: [...test], ...Object.fromEntries(given) };
}

function textOrOmitted(text: string): TemplateValue {
  return text === '' ? OMITTED_TEXT : text;
}

function listOrOmitted(list: readonly string[]): TemplateValue {
  return list.length === 0 ? OMITTED_LIST : [...list];
}
