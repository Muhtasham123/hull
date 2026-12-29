import { findEnd } from './text-layout';

describe('findEnd', () => {
  it('counts columns on one row', () => {
    expect(findEnd('', 80)).toEqual({ row: 0, column: 0 });
    expect(findEnd('docker', 80)).toEqual({ row: 0, column: 6 });
  });

  it('wraps long text, and goes to a new row when a row is exactly full', () => {
    expect(findEnd('abcdefghijkl', 10)).toEqual({ row: 1, column: 2 });
    expect(findEnd('abcdefghij', 10)).toEqual({ row: 1, column: 0 });
  });

  it('goes on from where other text ended', () => {
    expect(findEnd('abc', 10, { row: 1, column: 8 })).toEqual({ row: 2, column: 1 });
  });

  it('knows wide signs, accents, tabs and line breaks', () => {
    expect(findEnd('漢字', 10)).toEqual({ row: 0, column: 4 });
    expect(findEnd('abc漢', 4)).toEqual({ row: 1, column: 2 });
    expect(findEnd('e\u0301', 10)).toEqual({ row: 0, column: 1 });
    expect(findEnd('a\tb', 80)).toEqual({ row: 0, column: 9 });
    expect(findEnd('ab\nc', 80)).toEqual({ row: 1, column: 1 });
  });
});
