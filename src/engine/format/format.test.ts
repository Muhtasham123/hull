import { formatAge, formatAgeFromWholeSeconds, formatDuration } from './age';
import {
  formatBinarySize,
  formatDecimalSize,
  formatLikeGoG,
  parseMemorySize,
  TOTAL_SIZE_DIGITS,
} from './size';
import { DOCKER_TOP_TABLE, formatTable, padStart, shortenWithEllipsis } from './table';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe('formatDecimalSize', () => {
  it.each([
    [0, '0B'],
    [3, '3B'],
    [13, '13B'],
    [9_490, '9.49kB'],
    [25_900, '25.9kB'],
    [2_048, '2.05kB'],
    [3_970_000, '3.97MB'],
    [103_000_000, '103MB'],
    [299_400_000, '299MB'],
  ])('shows %i bytes as %s, like docker images', (sizeBytes, expected) => {
    expect(formatDecimalSize(sizeBytes)).toBe(expected);
  });

  it.each([
    [4_096, '4.096kB'],
    [8_192, '8.192kB'],
    [12_288, '12.29kB'],
    [16_384, '16.38kB'],
    [57_344, '57.34kB'],
  ])('shows %i bytes as %s, like the prune totals', (sizeBytes, expected) => {
    expect(formatDecimalSize(sizeBytes, TOTAL_SIZE_DIGITS)).toBe(expected);
  });
});

describe('formatBinarySize', () => {
  it.each([
    [6_401_556, '6.105MiB'],
    [16_869_000_000, '15.71GiB'],
    [8 * 1024 ** 3, '8GiB'],
    [0, '0B'],
  ])('shows %i bytes as %s, like docker stats', (sizeBytes, expected) => {
    expect(formatBinarySize(sizeBytes)).toBe(expected);
  });
});

describe('formatLikeGoG', () => {
  it('switches to an exponent once rounding needs it, as Go does', () => {
    expect(formatLikeGoG(999.9, 3)).toBe('1e+03');
  });

  it('rounds an exact tie to the even digit, as Go does', () => {
    expect(formatLikeGoG(2.125, 3)).toBe('2.12');
    expect(formatLikeGoG(2.375, 3)).toBe('2.38');
  });

  it('writes small numbers with a negative exponent', () => {
    expect(formatLikeGoG(0.000012, 3)).toBe('1.2e-05');
  });
});

describe('parseMemorySize', () => {
  it.each([
    ['64m', 67_108_864],
    ['6m', 6_291_456],
    ['1g', 1_073_741_824],
    ['512k', 524_288],
    ['100', 100],
    ['64MB', 67_108_864],
  ])('reads %s', (text, expected) => {
    expect(parseMemorySize(text)).toBe(expected);
  });

  it('refuses text that is not a size', () => {
    expect(parseMemorySize('abc')).toBeNull();
  });
});

describe('formatDuration', () => {
  it.each([
    [0, 'Less than a second'],
    [999, 'Less than a second'],
    [SECOND, '1 second'],
    [59 * SECOND, '59 seconds'],
    [MINUTE, 'About a minute'],
    [2 * MINUTE - 1, 'About a minute'],
    [3 * MINUTE, '3 minutes'],
    [HOUR, 'About an hour'],
    [89 * MINUTE, 'About an hour'],
    [90 * MINUTE, '2 hours'],
    [47 * HOUR, '47 hours'],
    [3 * DAY, '3 days'],
    [11 * DAY, '11 days'],
    [14 * DAY, '2 weeks'],
    [49 * DAY, '7 weeks'],
    [60 * DAY, '2 months'],
    [800 * DAY, '2 years'],
  ])('describes %i ms as %s', (durationMs, expected) => {
    expect(formatDuration(durationMs)).toBe(expected);
  });

  it('adds "ago" for ages', () => {
    expect(formatAge(0, 3 * SECOND)).toBe('3 seconds ago');
  });

  it('counts some ages from whole seconds, as docker ps does for CREATED', () => {
    expect(formatAgeFromWholeSeconds(800, 1500)).toBe('1 second ago');
    expect(formatAge(800, 1500)).toBe('Less than a second ago');
  });
});

describe('formatTable', () => {
  it('lays out docker ps exactly as captured', () => {
    const lines = formatTable(
      ['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES'],
      [
        [
          'f8f6b4d14796',
          'nginx:alpine',
          '"/docker-entrypoint.…"',
          '1 second ago',
          'Up Less than a second',
          '0.0.0.0:8080->80/tcp',
          'web',
        ],
      ],
    );

    expect(lines).toEqual([
      'CONTAINER ID   IMAGE          COMMAND                  CREATED        STATUS                  PORTS                  NAMES',
      'f8f6b4d14796   nginx:alpine   "/docker-entrypoint.…"   1 second ago   Up Less than a second   0.0.0.0:8080->80/tcp   web',
    ]);
  });

  it('keeps an empty column 10 wide, as docker ps -a does', () => {
    const lines = formatTable(
      ['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES'],
      [
        [
          '2d0cc355c765',
          'alpine',
          `"sh -c 'exit 3'"`,
          '1 second ago',
          'Exited (3) Less than a second ago',
          '',
          'adoring_archimedes',
        ],
      ],
    );

    expect(lines).toEqual([
      'CONTAINER ID   IMAGE     COMMAND            CREATED        STATUS                              PORTS     NAMES',
      `2d0cc355c765   alpine    "sh -c 'exit 3'"   1 second ago   Exited (3) Less than a second ago             adoring_archimedes`,
    ]);
  });

  it('uses a minimum width of 20 for docker top', () => {
    const lines = formatTable(
      ['UID', 'PID', 'CMD'],
      [['root', '22059', 'nginx']],
      DOCKER_TOP_TABLE,
    );

    expect(lines).toEqual([
      'UID                 PID                 CMD',
      'root                22059               nginx',
    ]);
  });
});

describe('text helpers', () => {
  it('cuts long text to the length with an ellipsis', () => {
    expect(shortenWithEllipsis('/docker-entrypoint.sh nginx -g', 20)).toBe('/docker-entrypoint.…');
    expect(shortenWithEllipsis('sleep 300', 20)).toBe('sleep 300');
  });

  it('pads at the start for right-aligned columns', () => {
    expect(padStart('13.1MB', 10)).toBe('    13.1MB');
  });
});
