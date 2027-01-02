import type { OptionDefinition } from '../types/command';
import { readKnownFlags } from './known-flags';
import type { OptionParseResult } from './option-parser';
import { describeFlag, parseOptions } from './option-parser';

/*
 * The error texts in these tests come from docs/real-output/06-help-and-flags.md.
 */

const RUN_OPTIONS: OptionDefinition[] = [
  { name: 'detach', shortName: 'd', kind: 'flag', description: '' },
  { name: 'interactive', shortName: 'i', kind: 'flag', description: '' },
  { name: 'tty', shortName: 't', kind: 'flag', description: '' },
  { name: 'name', kind: 'text', description: '' },
  { name: 'publish', shortName: 'p', kind: 'list', description: '' },
  { name: 'env', shortName: 'e', kind: 'list', description: '' },
  { name: 'label', shortName: 'l', kind: 'key-value', description: '' },
  { name: 'memory', shortName: 'm', kind: 'size', description: '' },
  { name: 'cpus', kind: 'decimal', description: '' },
  { name: 'pids-limit', kind: 'number', description: '' },
  { name: 'hostname', shortName: 'h', kind: 'text', description: '' },
];

const PS_OPTIONS: OptionDefinition[] = [
  { name: 'all', shortName: 'a', kind: 'flag', description: '' },
  { name: 'last', shortName: 'n', kind: 'number', description: '' },
  { name: 'filter', shortName: 'f', kind: 'filter', description: '' },
];

const KNOWN_RUN_FLAGS = readKnownFlags(
  [
    'Options:',
    '      --privileged                       Give extended privileges to this container',
    '      --gpus gpu-request                 GPU devices to add to the container',
  ].join('\n'),
);

function parseRun(...words: string[]): OptionParseResult {
  return parseOptions({
    words,
    options: RUN_OPTIONS,
    readKnownFlags: () => KNOWN_RUN_FLAGS,
    stopsAtFirstArgument: true,
  });
}

function parsePs(...words: string[]): OptionParseResult {
  return parseOptions({
    words,
    options: PS_OPTIONS,
    readKnownFlags: () => [],
    stopsAtFirstArgument: false,
  });
}

function expectParsed(result: OptionParseResult) {
  if (result.kind !== 'parsed') {
    throw new Error(`Expected the options to parse, got ${JSON.stringify(result)}`);
  }
  return result.parsed;
}

describe('parseOptions', () => {
  describe('reading values', () => {
    it('reads flags, values and arguments', () => {
      const parsed = expectParsed(parseRun('-d', '--name', 'web', '-p', '8080:80', 'nginx'));

      expect(parsed.options).toEqual({ detach: true, name: 'web', publish: ['8080:80'] });
      expect(parsed.arguments).toEqual(['nginx']);
    });

    it('reads grouped short flags and a value glued to the last one', () => {
      const parsed = expectParsed(parseRun('-dit', '-p8080:80', 'alpine'));

      expect(parsed.options).toEqual({
        detach: true,
        interactive: true,
        tty: true,
        publish: ['8080:80'],
      });
    });

    it('takes the rest of a group as the value of a value flag', () => {
      const parsed = expectParsed(parseRun('-dp', '8080:80', 'alpine'));

      expect(parsed.options).toEqual({ detach: true, publish: ['8080:80'] });
    });

    it('reads --name=value and -p=value', () => {
      const parsed = expectParsed(parseRun('--name=web', '-p=80', 'alpine'));

      expect(parsed.options).toEqual({ name: 'web', publish: ['80'] });
    });

    it('keeps every value of a repeated list option', () => {
      const parsed = expectParsed(parseRun('-e', 'A=1', '-e', 'B=2', '-l', 'x=y', 'alpine'));

      expect(parsed.options['env']).toEqual(['A=1', 'B=2']);
      expect(parsed.options['label']).toEqual(['x=y']);
    });

    it('keeps the last value of a repeated text option', () => {
      const parsed = expectParsed(parseRun('--name', 'a', '--name', 'b', 'alpine'));

      expect(parsed.options['name']).toBe('b');
    });

    it('converts sizes, decimals and numbers', () => {
      const parsed = expectParsed(
        parseRun('-m', '512m', '--cpus', '1.5', '--pids-limit', '100', 'alpine'),
      );

      expect(parsed.options).toEqual({ memory: 512 * 1024 * 1024, cpus: 1.5, 'pids-limit': 100 });
    });

    it('reads Go spellings of true and false', () => {
      expect(expectParsed(parseRun('-d=false', 'alpine')).options['detach']).toBe(false);
      expect(expectParsed(parseRun('--detach=T', 'alpine')).options['detach']).toBe(true);
    });

    it('stops reading options at the first argument for docker run', () => {
      const parsed = expectParsed(parseRun('alpine', 'ls', '-la', '--help'));

      expect(parsed.arguments).toEqual(['alpine', 'ls', '-la', '--help']);
      expect(parsed.options).toEqual({});
    });

    it('reads options after arguments for other commands', () => {
      const parsed = expectParsed(parsePs('web', '-a', 'db'));

      expect(parsed.arguments).toEqual(['web', 'db']);
      expect(parsed.options).toEqual({ all: true });
    });

    it('treats everything after -- as arguments', () => {
      const parsed = expectParsed(parsePs('--', '-a'));

      expect(parsed.arguments).toEqual(['-a']);
    });

    it('treats a lone dash as an argument', () => {
      expect(expectParsed(parsePs('-')).arguments).toEqual(['-']);
    });

    it('accepts a filter of the form name=value', () => {
      expect(expectParsed(parsePs('-f', 'status=exited')).options['filter']).toEqual([
        'status=exited',
      ]);
    });
  });

  describe('help', () => {
    it('stops for --help', () => {
      expect(parsePs('-a', '--help')).toEqual({ kind: 'help', isDeprecatedShorthand: false });
    });

    it('notes that -h is deprecated', () => {
      expect(parsePs('-h')).toEqual({ kind: 'help', isDeprecatedShorthand: true });
    });

    it('treats -h as a flag of its own when the command has one', () => {
      expect(parseRun('-h')).toEqual({
        kind: 'flag-error',
        message: "flag needs an argument: 'h' in -h",
      });
    });
  });

  describe('errors Docker prints', () => {
    it.each([
      [['--nme', 'x', 'alpine'], 'unknown flag: --nme'],
      [['-z', 'alpine'], "unknown shorthand flag: 'z' in -z"],
      [['-zd', 'alpine'], "unknown shorthand flag: 'z' in -zd"],
      [['--name'], 'flag needs an argument: --name'],
      [['-p'], "flag needs an argument: 'p' in -p"],
      [
        ['-d=nope', 'alpine'],
        'invalid argument "nope" for "-d, --detach" flag: strconv.ParseBool: parsing "nope": invalid syntax',
      ],
      [
        ['--memory', 'abc', 'alpine'],
        `invalid argument "abc" for "-m, --memory" flag: invalid size: 'abc'`,
      ],
      [
        ['--cpus', 'abc', 'alpine'],
        'invalid argument "abc" for "--cpus" flag: failed to parse abc as a rational number',
      ],
      [
        ['--pids-limit', 'abc', 'alpine'],
        'invalid argument "abc" for "--pids-limit" flag: strconv.ParseInt: parsing "abc": invalid syntax',
      ],
      [['---x'], 'bad flag syntax: ---x'],
    ])('docker run %j says %s', (words, message) => {
      expect(parseRun(...words)).toEqual({ kind: 'flag-error', message });
    });

    it.each([
      [
        ['-n', 'abc'],
        'invalid argument "abc" for "-n, --last" flag: strconv.ParseInt: parsing "abc": invalid syntax',
      ],
      [['--last'], 'flag needs an argument: --last'],
      [
        ['--filter', 'abc'],
        'invalid argument "abc" for "-f, --filter" flag: bad format of filter (expected name=value)',
      ],
    ])('docker ps %j says %s', (words, message) => {
      expect(parsePs(...words)).toEqual({ kind: 'flag-error', message });
    });
  });

  describe('real flags the simulator does not have', () => {
    it('reports a real long flag as unsupported', () => {
      expect(parseRun('--privileged', 'alpine')).toEqual({
        kind: 'unsupported-flag',
        flagName: 'privileged',
      });
    });

    it('reports a real flag that takes a value as unsupported', () => {
      expect(parseRun('--gpus=all', 'alpine')).toEqual({
        kind: 'unsupported-flag',
        flagName: 'gpus',
      });
    });
  });
});

describe('describeFlag', () => {
  it('names a flag the way Docker errors do', () => {
    expect(describeFlag({ name: 'last', shortName: 'n' })).toBe('-n, --last');
    expect(describeFlag({ name: 'cpus' })).toBe('--cpus');
  });
});
