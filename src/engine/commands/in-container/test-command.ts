import { fileViewOf } from '../../files/file-target';
import { lookUp } from '../../files/file-view';
import { resolvePath } from '../../files/paths';
import type { ShellCommandContext } from '../../types/command';
import type { FileEntry } from '../../types/machine';

/*
 * "test" and "[", which print nothing and answer with their exit code. Health checks use them,
 * as in "test -f /ready". Anything but one question gives null: not simulated.
 */

const TEXT_QUESTIONS: ReadonlyMap<string, (text: string) => boolean> = new Map([
  ['-n', (text: string) => text !== ''],
  ['-z', (text: string) => text === ''],
]);

const FILE_QUESTIONS: ReadonlyMap<string, (entry: FileEntry) => boolean> = new Map([
  ['-e', () => true],
  ['-f', (entry: FileEntry) => entry.kind === 'file'],
  ['-d', (entry: FileEntry) => entry.kind === 'directory'],
  ['-s', (entry: FileEntry) => entry.kind !== 'file' || entry.sizeBytes > 0],
]);

/** The words after "test", or after "[" without the "]" that closes it. */
export function answerTest(words: readonly string[], context: ShellCommandContext): boolean | null {
  const [first = '', second = '', third] = words;
  if (first === '!') {
    const answer = answerTest(words.slice(1), context);
    return answer === null ? null : !answer;
  }
  if (words.length === 2) {
    return TEXT_QUESTIONS.get(first)?.(second) ?? answerFileQuestion(first, second, context);
  }
  if (words.length === 3 && third !== undefined && ['=', '!='].includes(second)) {
    return (first === third) === (second === '=');
  }
  return null;
}

function answerFileQuestion(
  question: string,
  typedPath: string,
  context: ShellCommandContext,
): boolean | null {
  const ask = FILE_QUESTIONS.get(question);
  if (ask === undefined) {
    return null;
  }
  const path = resolvePath(typedPath, context.currentDirectory, context.homeDirectory);
  const found = lookUp(fileViewOf(context.machine, context.files), path);
  if (found.kind === 'found') {
    return ask(found.entry);
  }
  return found.kind === 'missing' ? false : null;
}
