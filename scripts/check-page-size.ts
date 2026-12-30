import { readdirSync, readFileSync } from 'node:fs';
import { LESSON_LIMIT_BYTES, measureLessonPage } from './page-size.ts';

/*
 * Runs after the build and fails when a lesson page is over its budget. "--files" also
 * lists what each page loads.
 */

const SITE_FOLDER = new URL('../dist/', import.meta.url);
const showsFiles = process.argv.includes('--files');

function readBuiltFile(path: string): string {
  return readFileSync(new URL(path.replace(/^\//, ''), SITE_FOLDER), 'utf8');
}

function toKilobytes(bytes: number): string {
  return `${(bytes / 1000).toFixed(1)} KB`;
}

const pages = readdirSync(new URL('learn/', SITE_FOLDER), { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.html'))
  .map((path) => `learn/${path.replaceAll('\\', '/')}`);
if (pages.length === 0) {
  throw new Error('There are no lesson pages in dist. Build the site first.');
}

for (const page of pages) {
  const { bytes, files } = measureLessonPage(readBuiltFile(page), { readScript: readBuiltFile });
  const isTooLarge = bytes > LESSON_LIMIT_BYTES;
  const verdict = isTooLarge ? 'TOO LARGE' : 'ok';
  process.stdout.write(
    `${verdict}  ${page}: ${toKilobytes(bytes)} of JavaScript, limit ${toKilobytes(LESSON_LIMIT_BYTES)}\n`,
  );
  if (isTooLarge || showsFiles) {
    for (const file of files) {
      process.stdout.write(`    ${toKilobytes(file.bytes)}  ${file.name}\n`);
    }
  }
  if (isTooLarge) {
    process.exitCode = 1;
  }
}
