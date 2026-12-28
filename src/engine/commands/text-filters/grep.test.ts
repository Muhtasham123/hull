import { basicPatternToRegExp } from './grep';

describe('basicPatternToRegExp', () => {
  it('keeps dots, stars, brackets and anchors', () => {
    const pattern = basicPatternToRegExp('^we*b[0-9].$', false);
    expect(pattern?.test('web1x')).toBe(true);
    expect(pattern?.test('a web1x')).toBe(false);
  });

  it('treats the extended operators as plain characters, as basic patterns do', () => {
    expect(basicPatternToRegExp('a+b', false)?.test('a+b')).toBe(true);
    expect(basicPatternToRegExp('a+b', false)?.test('aab')).toBe(false);
    expect(basicPatternToRegExp('(x)|y', false)?.test('(x)|y')).toBe(true);
  });

  it('gives up on backslashes and broken brackets', () => {
    expect(basicPatternToRegExp('a\\+', false)).toBeNull();
    expect(basicPatternToRegExp('[a', false)).toBeNull();
  });

  it('ignores case when asked', () => {
    expect(basicPatternToRegExp('apple', true)?.test('Apple')).toBe(true);
  });
});
