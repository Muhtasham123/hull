import {
  baseName,
  childPath,
  displayPath,
  isSameOrInside,
  normalisePath,
  parentDirectory,
  resolvePath,
} from './paths';

const HOME = '/home/student';

describe('resolvePath', () => {
  it.each([
    ['notes', '/home/student/notes'],
    ['./notes/', '/home/student/notes'],
    ['notes//b.txt', '/home/student/notes/b.txt'],
    ['..', '/home'],
    ['../..', '/'],
    ['../../../..', '/'],
    ['/', '/'],
    ['/etc/../tmp', '/tmp'],
    ['~', '/home/student'],
    ['~/notes', '/home/student/notes'],
    ['.', '/home/student'],
  ])('resolves %s from the home directory', (typed, expected) => {
    expect(resolvePath(typed, HOME, HOME)).toBe(expected);
  });

  it('treats a tilde in the middle as a normal character', () => {
    expect(resolvePath('a~b', HOME, HOME)).toBe('/home/student/a~b');
    expect(resolvePath('~other', '/', HOME)).toBe('/~other');
  });

  it('resolves from the root', () => {
    expect(resolvePath('etc', '/', HOME)).toBe('/etc');
  });
});

describe('path parts', () => {
  it('finds the parent directory', () => {
    expect(parentDirectory('/home/student')).toBe('/home');
    expect(parentDirectory('/home')).toBe('/');
    expect(parentDirectory('/')).toBe('/');
  });

  it('finds the base name', () => {
    expect(baseName('/home/student/b.txt')).toBe('b.txt');
    expect(baseName('/')).toBe('/');
  });

  it('joins a directory and a name', () => {
    expect(childPath('/', 'etc')).toBe('/etc');
    expect(childPath('/etc', 'hostname')).toBe('/etc/hostname');
  });

  it('tells whether a path is inside a directory', () => {
    expect(isSameOrInside('/home/student', HOME)).toBe(true);
    expect(isSameOrInside('/home/student/notes', HOME)).toBe(true);
    expect(isSameOrInside('/home/students', HOME)).toBe(false);
    expect(isSameOrInside('/etc', '/')).toBe(true);
  });

  it('normalises repeated slashes and dots', () => {
    expect(normalisePath('//a/./b//')).toBe('/a/b');
  });
});

describe('displayPath', () => {
  it('shows the home directory as a tilde', () => {
    expect(displayPath(HOME, HOME)).toBe('~');
    expect(displayPath('/home/student/notes', HOME)).toBe('~/notes');
    expect(displayPath('/home/students', HOME)).toBe('/home/students');
    expect(displayPath('/', HOME)).toBe('/');
  });
});
