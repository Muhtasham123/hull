import { findRecordedBlock, readRecordedBlocks } from '../../../tests/real-output';
import { listContextPaths, readDockerignore } from './dockerignore';

function isIgnored(text: string, path: string): boolean {
  return readDockerignore(text)(path);
}

describe('.dockerignore', () => {
  it('leaves out the same files as Docker did', () => {
    const files = ['.dockerignore', '.dockerignore.off', '.env', 'Dockerfile', 'README.md'];
    files.push('debug.log', 'index.js', 'keep.log', 'logs/deep.log', 'node_modules/a/big.js');
    const text = '# comment\nnode_modules\n**/*.log\n!keep.log\n.env\n*.md\n';
    const [, withIgnoreFile] = readRecordedBlocks('24-dockerfile-errors.md').filter(
      ({ command }) => command === 'docker build --progress=plain -t ign .',
    );
    const copied = withIgnoreFile?.lines.flatMap((line) => / \.\/(.*)$/.exec(line)?.[1] ?? []);
    const paths = listContextPaths(
      files.map((file) => `/home/student/app/${file}`),
      '/home/student/app',
      readDockerignore(text),
    );
    // "COPY . ." and "find . -type f | sort" stand in the recording too.
    expect(paths).toEqual(copied?.filter((path) => files.includes(path)));
    expect(paths).toHaveLength(5);
    expect(findRecordedBlock('24-dockerfile-errors.md', 'docker build -t ign .').exitCode).toBe(0);
  });

  it.each([
    ['*.log', 'a.log', true],
    ['*.log', 'logs/a.log', false],
    ['*/*.log', 'logs/a.log', true],
    ['**/*.log', 'a.log', true],
    ['**/*.log', 'logs/old/a.log', true],
    ['**/temp', 'a/temp/b.txt', true],
    ['src/**', 'src/a/b.js', true],
    ['a?.txt', 'ab.txt', true],
    ['a?.txt', 'a.txt', false],
    ['/build/', 'build/x', true],
    ['./build', 'build/x', true],
    ['build', 'src/build/x', false],
    ['.env', '.env.example', false],
    ['a.b', 'aXb', false],
    ['', 'a', false],
  ])('the pattern "%s" and the path "%s": %s', (pattern, path, expected) => {
    expect(isIgnored(`${pattern}\n`, path)).toBe(expected);
  });

  it('lets the last pattern that fits decide', () => {
    expect(isIgnored('*.md\n!README.md', 'README.md')).toBe(false);
    expect(isIgnored('!README.md\n*.md', 'README.md')).toBe(true);
    expect(isIgnored('node_modules\n!node_modules/keep', 'node_modules/keep/a.js')).toBe(false);
  });

  it('skips comments, and spaces around a pattern', () => {
    expect(isIgnored('# a.txt\n  b.txt  \r\n', 'b.txt')).toBe(true);
    expect(isIgnored('# a.txt', 'a.txt')).toBe(false);
  });
});
