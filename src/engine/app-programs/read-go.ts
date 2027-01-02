/*
 * The Go programs the simulator understands: "main" prints fixed texts with fmt.Println.
 * Anything else gives an honest message, and a misspelled function gives the compiler's error.
 */

export type GoProgram =
  | { kind: 'prints'; lines: string[] }
  | { kind: 'undefined'; name: string; line: number; column: number }
  | { kind: 'not-understood'; line: number };

const PRINT = /^fmt\.Println\((.*)\)$/;
const MISSPELLED = /^(fmt\.(Print[a-z]*))\(/;
const KNOWN_PRINTS = new Set(['Print', 'Println', 'Printf']);

type Place = 'top' | 'imports' | 'main' | 'after';

/** The lines that hold the program together, and where each one leads. */
const NEXT_PLACES: Readonly<Record<Place, Readonly<Record<string, Place>>>> = {
  top: {
    'package main': 'top',
    'import "fmt"': 'top',
    'import (': 'imports',
    'func main() {': 'main',
  },
  imports: { '"fmt"': 'imports', ')': 'top' },
  main: { '}': 'after' },
  after: {},
};

export function readGoProgram(source: string): GoProgram {
  const lines = source.split('\n').map((line) => line.replace(/\s*\/\/[^"]*$/, ''));
  const printed: string[] = [];
  let place: Place = 'top';
  for (const [index, line] of lines.entries()) {
    const text = line.trim();
    const next: Place | undefined = text === '' ? place : NEXT_PLACES[place][text];
    if (next !== undefined) {
      place = next;
      continue;
    }
    const statement = place === 'main' ? readStatement(text) : null;
    if (statement === null) {
      const misspelled = place === 'main' ? findMisspelled(line, index + 1) : null;
      return misspelled ?? { kind: 'not-understood', line: index + 1 };
    }
    printed.push(statement);
  }
  return place === 'after'
    ? { kind: 'prints', lines: printed }
    : { kind: 'not-understood', line: lines.length };
}

/** fmt.Println("a", 1): texts and whole numbers, with a space between them. */
function readStatement(text: string): string | null {
  const inside = PRINT.exec(text)?.[1];
  if (inside === undefined) {
    return null;
  }
  if (inside.trim() === '') {
    return '';
  }
  const values = inside.match(/"(?:[^"\\]|\\.)*"|-?\d+|[^,\s]+/g) ?? [];
  const isSimple = values.every((value) => /^("[^"\\]*"|-?\d+)$/.test(value));
  const isComplete = values.join(',') === inside.replace(/("[^"]*")|\s+/g, '$1');
  return isSimple && isComplete
    ? values.map((value) => value.replace(/^"|"$/g, '')).join(' ')
    : null;
}

function findMisspelled(line: string, number: number): GoProgram | null {
  const [, name, print] = MISSPELLED.exec(line.trim()) ?? [];
  if (name === undefined || print === undefined || KNOWN_PRINTS.has(print)) {
    return null;
  }
  // The compiler points at the name after "fmt.", and counts a tab as one column.
  const column = line.length - line.trimStart().length + 'fmt.'.length + 1;
  return { kind: 'undefined', name, line: number, column };
}
