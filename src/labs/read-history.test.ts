import { hasRun, splitCommands } from './read-history';

describe('splitCommands', () => {
  it('splits a line at everything that joins commands', () => {
    expect(splitCommands('cd notes&&ls -l | wc -l; echo hi || pwd')).toEqual([
      ['cd', 'notes'],
      ['ls', '-l'],
      ['wc', '-l'],
      ['echo', 'hi'],
      ['pwd'],
    ]);
    expect(splitCommands('  ')).toEqual([]);
  });
});

describe('hasRun', () => {
  const isList = ([name]: readonly string[]): boolean => name === 'ls';

  it('counts only a line that worked', () => {
    expect(hasRun({ line: 'cd / && ls', exitCode: 0, isOnHost: true }, isList)).toBe(true);
    expect(hasRun({ line: 'ls nothing', exitCode: 2, isOnHost: true }, isList)).toBe(false);
    expect(hasRun({ line: 'echo ls', exitCode: 0, isOnHost: true }, isList)).toBe(false);
  });
});
