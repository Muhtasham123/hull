import {
  formatBusyBoxColumns,
  formatBusyBoxLongListing,
  formatGnuColumns,
  formatLsDate,
  gnuIndent,
} from './ls-format';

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

describe('formatBusyBoxColumns', () => {
  it('makes every column as wide as the longest name, as Alpine ls did', () => {
    const names = ['bin', 'dev', 'etc', 'home', 'lib', 'media', 'mnt', 'opt', 'var'];
    // Recorded in 05-shells.md at 160 columns: "bin    dev    etc    home ...".
    expect(formatBusyBoxColumns(names, 160)).toEqual([
      'bin    dev    etc    home   lib    media  mnt    opt    var',
    ]);
  });

  it('fills columns top to bottom when the names do not fit on one line', () => {
    expect(formatBusyBoxColumns(['a', 'bb', 'c', 'd', 'e'], 13)).toEqual(['a   c   e', 'bb  d']);
  });

  it('prints nothing for no names, and one name a line when a column does not fit', () => {
    expect(formatBusyBoxColumns([], 80)).toEqual([]);
    expect(formatBusyBoxColumns(['long-name', 'x'], 4)).toEqual(['long-name', 'x']);
  });
});

describe('formatBusyBoxLongListing', () => {
  it('pads the columns to the widths BusyBox uses', () => {
    const nowMs = Date.UTC(2026, 11, 27, 21, 23);
    const lines = formatBusyBoxLongListing(
      [
        {
          name: 'a',
          linkCount: 1,
          entry: {
            kind: 'file',
            mode: '-rw-r--r--',
            owner: 'root',
            group: 'root',
            content: '',
            sizeBytes: 0,
            modifiedAtMs: nowMs,
          },
        },
        {
          name: 'sh',
          linkCount: 1,
          entry: {
            kind: 'symlink',
            owner: 'root',
            group: 'root',
            target: '/bin/busybox',
            modifiedAtMs: nowMs,
          },
        },
      ],
      nowMs,
    );

    // The first line is recorded in 05-shells.md, from "ls -l /data" in Alpine.
    expect(lines).toEqual([
      '-rw-r--r--    1 root     root             0 Dec 27 21:23 a',
      'lrwxrwxrwx    1 root     root            12 Dec 27 21:23 sh -> /bin/busybox',
    ]);
  });
});
