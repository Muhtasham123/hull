import { readdirSync, readFileSync } from 'node:fs';

/*
 * GitHub runs the browser tests in parts, and .github/workflows/verify.yml says with a
 * pattern which files each part has. A file that no part has would never run there, and
 * nothing would say so.
 */

const PROJECT = new URL('../', import.meta.url);

function readPatterns(): RegExp[] {
  const workflow = readFileSync(new URL('.github/workflows/verify.yml', PROJECT), 'utf8');
  // Playwright reads them the same way: as a pattern for the whole path, in any case.
  return [...workflow.matchAll(/^ +files: '(.+)'$/gm)].map(
    ([, pattern = '']) => new RegExp(pattern, 'i'),
  );
}

function listTestFiles(): string[] {
  return readdirSync(new URL('tests/e2e/', PROJECT))
    .filter((name) => name.endsWith('.spec.ts'))
    .map((name) => `/work/hull/tests/e2e/${name}`);
}

describe('the parts of the browser tests on GitHub', () => {
  it('have every test file, and each of them once', () => {
    const patterns = readPatterns();
    const files = listTestFiles();
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const parts = patterns.filter((pattern) => pattern.test(file));
      expect(parts, file).toHaveLength(1);
    }
  });

  it('are never empty', () => {
    for (const pattern of readPatterns()) {
      expect(
        listTestFiles().some((file) => pattern.test(file)),
        String(pattern),
      ).toBe(true);
    }
  });
});
