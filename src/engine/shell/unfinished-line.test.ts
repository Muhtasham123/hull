import { readUnfinishedLine } from './unfinished-line';

describe('readUnfinishedLine', () => {
  it('is null for a line that is complete, or that the shell cannot read', () => {
    expect(readUnfinishedLine('docker ps')).toBeNull();
    expect(readUnfinishedLine('')).toBeNull();
    expect(readUnfinishedLine('ls | | wc')).toBeNull();
    expect(readUnfinishedLine('echo \\\\')).toBeNull();
  });

  it('joins a line that ends in a backslash without a space or a line break', () => {
    expect(readUnfinishedLine('docker run -d \\')).toBe('docker run -d ');
    expect(readUnfinishedLine('echo "a\\')).toBe('echo "a');
  });

  it('waits for the command after && and |', () => {
    expect(readUnfinishedLine('docker ps &&')).toBe('docker ps && ');
    expect(readUnfinishedLine('docker ps |')).toBe('docker ps | ');
  });

  it('keeps the line break inside quotes', () => {
    expect(readUnfinishedLine('echo "a')).toBe('echo "a\n');
    expect(readUnfinishedLine("echo 'a\\")).toBe("echo 'a\\\n");
  });
});
