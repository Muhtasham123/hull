/*
 * Fills in the variables of an instruction and takes its quotes away. Docker does this for
 * every instruction but RUN, CMD and ENTRYPOINT, whose variables are left to the shell.
 */

export type FilledText =
  | { kind: 'filled'; text: string; undefinedNames: string[] }
  | { kind: 'unsupported'; what: string };

interface Filling {
  text: string;
  undefinedNames: string[];
  unsupported: string | null;
}

type ReadVariable = (name: string) => string | undefined;

interface Options {
  /** False for the name of a step, which shows the quotes as they were written. */
  removesQuotes: boolean;
}

export function fillVariables(
  text: string,
  readVariable: ReadVariable,
  options: Options = { removesQuotes: true },
): FilledText {
  const filling: Filling = { text: '', undefinedNames: [], unsupported: null };
  const keepMark = (mark: string) => (options.removesQuotes ? '' : mark);
  let index = 0;
  let quote: string | null = null;
  while (index < text.length) {
    const character = text.charAt(index);
    if (isQuoteMark(character, quote)) {
      quote = quote === null ? character : null;
      filling.text += keepMark(character);
      index += 1;
    } else if (character === '\\' && quote !== "'") {
      filling.text += keepMark('\\') + text.charAt(index + 1);
      index += 2;
    } else if (character === '$' && quote !== "'") {
      index += fillOne(text.slice(index), readVariable, filling);
    } else {
      filling.text += character;
      index += 1;
    }
  }
  return filling.unsupported === null
    ? { kind: 'filled', text: filling.text, undefinedNames: filling.undefinedNames }
    : { kind: 'unsupported', what: filling.unsupported };
}

/** Inside quotes, only the same mark again ends them. The other one is plain text. */
function isQuoteMark(character: string, openQuote: string | null): boolean {
  return openQuote === null ? character === '"' || character === "'" : character === openQuote;
}

const VARIABLE = /^\$(?:([A-Za-z_]\w*)|\{([A-Za-z_]\w*)(?:(:?[-+])([^}]*))?\})/;

/** Adds the value of the variable at the start of "rest". Returns how much text it took. */
function fillOne(rest: string, readVariable: ReadVariable, filling: Filling): number {
  const match = VARIABLE.exec(rest);
  if (match === null) {
    if (rest.startsWith('${')) {
      filling.unsupported = `"${rest.split('}', 1)[0] ?? rest}}" in a Dockerfile`;
    }
    filling.text += '$';
    return 1;
  }
  const [whole, plainName, nameInBraces, operator, word = ''] = match;
  const name = plainName ?? nameInBraces ?? '';
  const value = readVariable(name);
  if (operator !== undefined) {
    filling.text += applyOperator(operator, value, word);
    return whole.length;
  }
  if (value === undefined) {
    filling.undefinedNames.push(name);
  }
  filling.text += value ?? '';
  return whole.length;
}

/** "-" gives the word when the variable is not set, "+" gives it when it is. */
function applyOperator(operator: string, value: string | undefined, word: string): string {
  // With a colon, an empty variable counts as one that is not set.
  const isSet = operator.startsWith(':') ? Boolean(value) : value !== undefined;
  if (operator.endsWith('+')) {
    return isSet ? word : '';
  }
  return isSet ? (value ?? '') : word;
}
