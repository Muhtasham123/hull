import { isSameOrInside } from '../files/paths';

/*
 * ".dockerignore": which files of the build context stay on the student's computer. The
 * rules are those of Docker: one pattern on a line, "*" within one folder, "**" across
 * folders, "!" for an exception, and the last pattern that fits decides.
 */

interface IgnorePattern {
  expression: RegExp;
  /** "!keep.txt" brings a file back that an earlier pattern left out. */
  isException: boolean;
}

/** Answers whether a path of the context, such as "src/index.js", is left out. */
export type IgnoreRule = (contextPath: string) => boolean;

/** Reads the text of a ".dockerignore". An empty text leaves nothing out. */
export function readDockerignore(text: string): IgnoreRule {
  const patterns = text.split('\n').flatMap(readPattern);
  return (contextPath) => {
    let isIgnored = false;
    for (const { expression, isException } of patterns) {
      if (expression.test(contextPath)) {
        isIgnored = !isException;
      }
    }
    return isIgnored;
  };
}

function readPattern(line: string): IgnorePattern[] {
  // Only a "#" in the first column starts a comment, as in Docker.
  if (line.startsWith('#')) {
    return [];
  }
  const trimmed = line.trim();
  const isException = trimmed.startsWith('!');
  const path = cleanPath(isException ? trimmed.slice(1).trim() : trimmed);
  if (path === '') {
    return [];
  }
  // A pattern that fits a folder also fits everything inside it.
  return [{ expression: new RegExp(`^${toExpression(path)}(?:/.*)?$`), isException }];
}

/** "/src/", "./src" and "src" are the same place: the root of the context. */
function cleanPath(path: string): string {
  return path
    .split('/')
    .filter((part) => part !== '' && part !== '.')
    .join('/');
}

function toExpression(pattern: string): string {
  let expression = '';
  let index = 0;
  while (index < pattern.length) {
    const rest = pattern.slice(index);
    if (rest.startsWith('**/')) {
      // "**/" also stands for no folder at all, so "**/*.log" fits "a.log".
      expression += '(?:.*/)?';
      index += 3;
    } else if (rest.startsWith('**')) {
      expression += '.*';
      index += 2;
    } else {
      expression += characterExpression(rest.charAt(0));
      index += 1;
    }
  }
  return expression;
}

function characterExpression(character: string): string {
  switch (character) {
    case '*':
      return '[^/]*';
    case '?':
      return '[^/]';
    default:
      return character.replace(/[.+^${}()|[\]\\]/, '\\$&');
  }
}

/** The files of the context by their path inside it, without those that are left out. */
export function listContextPaths(
  hostPaths: readonly string[],
  contextFolder: string,
  isIgnored: IgnoreRule,
): string[] {
  return hostPaths
    .filter((path) => path !== contextFolder && isSameOrInside(path, contextFolder))
    .map((path) => path.slice(contextFolder === '/' ? 1 : contextFolder.length + 1))
    .filter((path) => !isIgnored(path))
    .sort();
}
