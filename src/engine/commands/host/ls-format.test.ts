import { formatGnuColumns, formatLsDate, gnuIndent } from './ls-format';

describe('formatGnuColumns', () => {
  it('uses a tab where GNU ls did', () => {
    // Recorded: "ls -C t | od -c" printed "abcdef\tlonger-name-here  q  x".
    expect(formatGnuColumns(['abcdef', 'longer-name-here', 'q', 'x'], 80)).toEqual([
      'abcdef\tlonger-name-here  q  x',
    ]);
  });

  it('fills columns top to bottom when the names do not fit on one line', () => {
    const names = ['bin', 'dev', 'etc', 'home', 'lib', 'media', 'mnt', 'opt'];
    // Four columns would need 21 characters, so three are used.
    expect(formatGnuColumns(names, 20)).toEqual([
      'bin  home   mnt',
      'dev  lib    opt',
      'etc  media',
    ]);
  });

  it('prints one name a line when even two columns do not fit', () => {
    expect(formatGnuColumns(['a-long-name', 'another-long-name'], 20)).toEqual([
      'a-long-name',
      'another-long-name',
    ]);
  });
});

describe('gnuIndent', () => {
  it('uses spaces when no tab stop is reached', () => {
    expect(gnuIndent(1, 3)).toBe('  ');
  });

  it('uses a tab and then spaces', () => {
    expect(gnuIndent(6, 10)).toBe('\t  ');
  });
});

describe('formatLsDate', () => {
  const now = Date.UTC(2026, 11, 27, 21, 43);

  it('shows the time for a recent file and the year for an old one', () => {
    expect(formatLsDate(Date.UTC(2026, 11, 27, 21, 21), now)).toBe('Dec 27 21:21');
    expect(formatLsDate(1711874463000, now)).toBe('Mar 31  2024');
  });

  it('shows the year for a file from the future', () => {
    expect(formatLsDate(now + 60_000, now)).toBe('Dec 27  2026');
  });
});
