import { HELP_TEXTS } from '../data/help-texts.data';
import { ROOT_HELP_TEXT } from './docker/root-help-text';
import { readKnownFlags } from './known-flags';

describe('readKnownFlags', () => {
  it('reads short names and whether a flag takes a value', () => {
    const flags = readKnownFlags(HELP_TEXTS['docker ps'] ?? '');

    expect(flags).toContainEqual({ name: 'all', shortName: 'a', takesValue: false });
    expect(flags).toContainEqual({ name: 'last', shortName: 'n', takesValue: true });
    expect(flags).toContainEqual({ name: 'format', takesValue: true });
  });

  it('reads value types with a dash, such as gpu-request', () => {
    const flags = readKnownFlags(HELP_TEXTS['docker run'] ?? '');

    expect(flags).toContainEqual({ name: 'gpus', takesValue: true });
    expect(flags).toContainEqual({ name: 'detach', shortName: 'd', takesValue: false });
  });

  it('reads the global options of the root help', () => {
    const flags = readKnownFlags(ROOT_HELP_TEXT);

    expect(flags).toContainEqual({ name: 'host', shortName: 'H', takesValue: true });
    expect(flags).toContainEqual({ name: 'version', shortName: 'v', takesValue: false });
  });

  it('ignores lines outside the options lists', () => {
    const flags = readKnownFlags(
      [
        'Usage:  docker x',
        '',
        '  --fake   not an option',
        '',
        'Options:',
        '      --real   yes',
      ].join('\n'),
    );

    expect(flags).toEqual([{ name: 'real', takesValue: false }]);
  });

  it('finds every flag line of every recorded help', () => {
    for (const [path, helpText] of Object.entries(HELP_TEXTS)) {
      const flagLines = helpText.split('\n').filter((line) => /^ {2}(-\w, | {4})--\w/.test(line));

      expect(readKnownFlags(helpText), path).toHaveLength(flagLines.length);
    }
  });
});
