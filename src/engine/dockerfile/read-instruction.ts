import { findClosestWord } from './closest-word';
import type { RawInstruction } from './dockerfile-lines';
import type { NameAndValue } from './instruction';
import {
  content,
  readCommand,
  unknownOption,
  unsupportedOption,
  wrong,
} from './instruction-reading';
import type { InstructionReading } from './instruction-reading';
import { readJsonWords, splitOptions, splitWords } from './instruction-words';
import { readHealthcheck } from './read-healthcheck';

/*
 * Reads one instruction. The error texts are those of
 * docs/real-output/24-dockerfile-errors.md.
 */

type ReadInstruction = (rest: string, keyword: string) => InstructionReading;

const READERS: Readonly<Record<string, ReadInstruction>> = {
  ADD: readCopy,
  ARG: readArg,
  CMD: (rest) => content({ kind: 'cmd', command: readCommand(rest) }),
  COPY: readCopy,
  ENTRYPOINT: (rest) => content({ kind: 'entrypoint', command: readCommand(rest) }),
  ENV: readPairs,
  EXPOSE: readList,
  FROM: readFrom,
  HEALTHCHECK: readHealthcheck,
  LABEL: readPairs,
  MAINTAINER: () => ({ kind: 'unsupported', what: 'MAINTAINER in a Dockerfile' }),
  ONBUILD: () => ({ kind: 'unsupported', what: 'ONBUILD in a Dockerfile' }),
  RUN: readRun,
  SHELL: readShell,
  STOPSIGNAL: readOneValue,
  USER: readOneValue,
  VOLUME: readList,
  WORKDIR: readOneValue,
};

const KEYWORDS = Object.keys(READERS);

export function readInstruction({ keyword, rest }: RawInstruction): InstructionReading {
  const read = READERS[keyword];
  if (read === undefined) {
    const closest = findClosestWord(keyword, KEYWORDS);
    const question = closest === null ? '' : ` (did you mean ${closest}?)`;
    return wrong(`unknown instruction: ${keyword}${question}`);
  }
  if (/(?:^|\s)<<-?["']?[A-Za-z_]/.test(rest)) {
    return { kind: 'unsupported', what: `${keyword} with "<<" in a Dockerfile` };
  }
  return read(rest, keyword);
}

const STAGE_NAME = /^[a-z][a-z0-9-_.]*$/i;

function readFrom(rest: string): InstructionReading {
  const { options, rest: words } = splitOptions(rest);
  const [option] = options;
  if (option !== undefined) {
    return option.name === 'platform'
      ? unsupportedOption('FROM', option.name)
      : unknownOption(option.name, ['platform']);
  }
  const [image, as, stageName, ...others] = splitWords(words);
  if (image !== undefined && as === undefined) {
    return content({ kind: 'from', image, stageName: null });
  }
  const isComplete = as?.toLowerCase() === 'as' && stageName !== undefined && others.length === 0;
  if (image === undefined || !isComplete) {
    return wrong('FROM requires either one or three arguments');
  }
  return STAGE_NAME.test(stageName)
    ? content({ kind: 'from', image, stageName })
    : wrong(
        `invalid name for build stage: "${stageName}", name can't start with a number or contain symbols`,
      );
}

const RUN_OPTIONS = ['device', 'mount', 'network', 'security'];

function readRun(rest: string): InstructionReading {
  const { options, rest: command } = splitOptions(rest);
  const [option] = options;
  if (option !== undefined) {
    return RUN_OPTIONS.includes(option.name)
      ? unsupportedOption('RUN', option.name)
      : unknownOption(option.name, RUN_OPTIONS);
  }
  return content({ kind: 'run', command: readCommand(command) });
}

const COPY_OPTIONS = ['chmod', 'chown', 'exclude', 'from', 'link', 'parents'];
const ADD_OPTIONS = ['checksum', 'chmod', 'chown', 'exclude', 'keep-git-dir', 'link', 'unpack'];

function readCopy(rest: string, keyword: string): InstructionReading {
  const { options, rest: paths } = splitOptions(rest);
  const optionProblem = findCopyOptionProblem(options, keyword);
  if (optionProblem !== null) {
    return optionProblem;
  }
  const words = readJsonWords(paths) ?? splitWords(paths);
  const destination = words.at(-1);
  if (words.length < 2 || destination === undefined) {
    // Docker says "only one" even when there is none.
    const problem = 'but only one was provided. Destination could not be determined';
    return wrong(`${keyword} requires at least two arguments, ${problem}`);
  }
  const sources = words.slice(0, -1);
  if (keyword === 'ADD' && sources.some(isNotPlainFile)) {
    return { kind: 'unsupported', what: 'ADD with a web address or an archive' };
  }
  return content({
    kind: keyword === 'COPY' ? 'copy' : 'add',
    sources,
    destination,
    from: valueOf(options, 'from'),
    chown: valueOf(options, 'chown'),
  });
}

function findCopyOptionProblem(
  options: readonly NameAndValue[],
  keyword: string,
): InstructionReading | null {
  const known = keyword === 'COPY' ? COPY_OPTIONS : ADD_OPTIONS;
  for (const { name, value } of options) {
    if (!known.includes(name)) {
      return unknownOption(name, known);
    }
    const isSimulated = name === 'from' || name === 'chown';
    if (!isSimulated || value === null || value === '') {
      return unsupportedOption(keyword, name);
    }
  }
  return null;
}

/** ADD downloads web addresses and unpacks archives, which COPY does not. */
function isNotPlainFile(source: string): boolean {
  return /^(?:https?|git|ssh):\/\/|^git@|\.(?:tar|tgz|gz|bz2|xz|zst)$/.test(source);
}

function valueOf(options: readonly NameAndValue[], name: string): string | null {
  return options.find((option) => option.name === name)?.value ?? null;
}

/** ENV and LABEL: "NAME=value" one or more times, or the old form "NAME value". */
function readPairs(rest: string, keyword: string): InstructionReading {
  const kind = keyword === 'ENV' ? 'env' : 'label';
  const words = splitWords(rest);
  const [first] = words;
  if (first === undefined) {
    return wrong(`${keyword} requires at least one argument`);
  }
  if (!first.includes('=')) {
    const value = rest.slice(first.length).trim();
    return value === ''
      ? wrong(`${keyword} must have two arguments`, false)
      : content({ kind, pairs: [{ name: first, value }] });
  }
  const wordWithoutValue = words.find((word) => !word.includes('='));
  return wordWithoutValue === undefined
    ? content({ kind, pairs: words.map(splitPair) })
    : wrong(
        `Syntax error - can't find = in "${wordWithoutValue}". Must be of the form: name=value`,
        false,
      );
}

function splitPair(word: string): NameAndValue {
  const index = word.indexOf('=');
  return index === -1
    ? { name: word, value: null }
    : { name: word.slice(0, index), value: word.slice(index + 1) };
}

function readArg(rest: string): InstructionReading {
  const words = splitWords(rest);
  return words.length === 0
    ? wrong('ARG requires at least one argument')
    : content({ kind: 'arg', pairs: words.map(splitPair) });
}

function readOneValue(rest: string, keyword: string): InstructionReading {
  // A path with spaces is one argument, as Docker reads it.
  if (rest === '') {
    return wrong(`${keyword} requires exactly one argument`);
  }
  const kind = keyword.toLowerCase();
  return content({ kind: kind as 'workdir' | 'user' | 'stopsignal', value: rest });
}

function readList(rest: string, keyword: string): InstructionReading {
  const values = readJsonWords(rest) ?? splitWords(rest);
  if (values.length === 0) {
    return wrong(`${keyword} requires at least one argument`);
  }
  return content({ kind: keyword === 'EXPOSE' ? 'expose' : 'volume', values });
}

function readShell(rest: string): InstructionReading {
  const words = readJsonWords(rest);
  return words === null || words.length === 0
    ? wrong('SHELL requires the arguments to be in JSON form')
    : content({ kind: 'shell', words });
}
