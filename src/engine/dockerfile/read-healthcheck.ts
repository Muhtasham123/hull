import { readDuration } from './duration';
import type { HealthcheckOptions, NameAndValue } from './instruction';
import {
  content,
  readCommand,
  unknownOption,
  unsupportedOption,
  wrong,
} from './instruction-reading';
import type { InstructionReading } from './instruction-reading';
import { splitOptions, splitWords } from './instruction-words';

/* Reads HEALTHCHECK, the only instruction with options that hold times and numbers. */

/** What Docker uses for an option that is left out. */
const HEALTHCHECK_DEFAULTS: HealthcheckOptions = {
  intervalMs: 30_000,
  timeoutMs: 30_000,
  startPeriodMs: 0,
  retries: 3,
};

const HEALTHCHECK_TIMES: Readonly<Record<string, 'intervalMs' | 'timeoutMs' | 'startPeriodMs'>> = {
  interval: 'intervalMs',
  timeout: 'timeoutMs',
  'start-period': 'startPeriodMs',
};

const HEALTHCHECK_OPTIONS = ['interval', 'retries', 'start-interval', 'start-period', 'timeout'];

export function readHealthcheck(rest: string): InstructionReading {
  const { options: typedOptions, rest: afterOptions } = splitOptions(rest);
  const options = { ...HEALTHCHECK_DEFAULTS };
  for (const option of typedOptions) {
    const problem = applyHealthcheckOption(options, option);
    if (problem !== null) {
      return problem;
    }
  }
  const [type] = splitWords(afterOptions);
  switch (type?.toUpperCase()) {
    case undefined:
      return wrong('HEALTHCHECK requires at least one argument');
    case 'NONE':
      return splitWords(afterOptions).length > 1
        ? wrong('HEALTHCHECK NONE takes no arguments')
        : content({ kind: 'healthcheck', command: null, options });
    case 'CMD': {
      const command = afterOptions.slice('CMD'.length).trim();
      return command === ''
        ? wrong('Missing command after HEALTHCHECK CMD')
        : content({ kind: 'healthcheck', command: readCommand(command), options });
    }
    default:
      return wrong(`Unknown type "${type?.toUpperCase() ?? ''}" in HEALTHCHECK (try CMD)`);
  }
}

/** Writes the option into "options", or says what is wrong with it. */
function applyHealthcheckOption(
  options: HealthcheckOptions,
  { name, value }: NameAndValue,
): InstructionReading | null {
  const text = value ?? '';
  if (!HEALTHCHECK_OPTIONS.includes(name)) {
    return unknownOption(name, HEALTHCHECK_OPTIONS);
  }
  const time = HEALTHCHECK_TIMES[name];
  if (time !== undefined) {
    const durationMs = readDuration(text);
    if (durationMs === null) {
      return wrong(`time: invalid duration "${text}"`);
    }
    options[time] = durationMs === 0 ? options[time] : durationMs;
    return null;
  }
  if (name === 'retries') {
    return applyRetries(options, text);
  }
  return unsupportedOption('HEALTHCHECK', `${name}=${text}`);
}

function applyRetries(options: HealthcheckOptions, text: string): InstructionReading | null {
  if (!/^\d+$/.test(text)) {
    // A number below 0 has another message, which is not recorded.
    return /^-\d+$/.test(text)
      ? unsupportedOption('HEALTHCHECK', `retries=${text}`)
      : wrong(`strconv.ParseInt: parsing "${text}": invalid syntax`);
  }
  // Docker reads 0 as "not set".
  options.retries = Number(text) === 0 ? HEALTHCHECK_DEFAULTS.retries : Number(text);
  return null;
}
