import type { ExistingFileEntry } from './file-view';
import { hasAccess } from './permissions';

function directory(mode: string, owner = 'root', group = 'root'): ExistingFileEntry {
  return { kind: 'directory', mode, owner, group, modifiedAtMs: 0 };
}

describe('hasAccess', () => {
  it('lets the owner into a home directory and keeps others out', () => {
    const home = directory('drwxr-x---', 'student', 'student');
    expect(hasAccess(home, 'student', 'read')).toBe(true);
    expect(hasAccess(home, 'ubuntu', 'read')).toBe(false);
    expect(hasAccess(home, 'ubuntu', 'enter')).toBe(false);
  });

  it("keeps the student out of root's directory and out of writing in /", () => {
    expect(hasAccess(directory('drwx------'), 'student', 'read')).toBe(false);
    expect(hasAccess(directory('drwxr-xr-x'), 'student', 'write')).toBe(false);
    expect(hasAccess(directory('drwxr-xr-x'), 'student', 'enter')).toBe(true);
  });

  it('lets anyone write in /tmp, whose sticky bit also allows entering', () => {
    expect(hasAccess(directory('drwxrwxrwt'), 'student', 'write')).toBe(true);
    expect(hasAccess(directory('drwxrwxrwt'), 'student', 'enter')).toBe(true);
  });

  it('lets root do anything', () => {
    expect(hasAccess(directory('d---------'), 'root', 'write')).toBe(true);
  });
});
