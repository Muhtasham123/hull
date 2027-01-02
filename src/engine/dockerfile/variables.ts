/*
 * Fills in the variables of an instruction and takes its quotes away. Docker does this for
 * every instruction but RUN, CMD and ENTRYPOINT, whose variables are left to the shell.
 */

export type FilledText =
  | { kind: 'filled'; text: string; undefinedNames: string[] }
  /** In Docker's words, without the line. */
  | { kind: 'wrong'; message: string }
  | { kind: 'unsupported'; what: string };

interface Filling {
  text: string;
  undefinedNames: string[];
  problem: Exclude<FilledText, { kind: 'filled' }> | null;
}

type ReadVariable = (name: string) => string | undefined;

interface Options {
  /**
   * False for the name of a step, which shows quotes and variables without a value as they
   * were written.
   */
  removesQuotes: boolean;
}

export function fillVariables(
  text: string,
  readVariable: ReadVariable,
  options: Options = { removesQuotes: true },
): FilledText {
  const filling: Filling = { text: '', undefinedNames: [], problem: null };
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
      const rest = text.slice(index);
      filling.problem ??= findProblem(rest, text);
      index += fillOne(rest, readVariable, filling, !options.removesQuotes);
    } else {
      filling.text += character;
      index += 1;
    }
  }
  if (quote !== null) {
    return openQuoteProblem(text, quote);
  }
  return (
    filling.problem ?? {
      kind: 'filled',
      text: filling.text,
      undefinedNames: filling.undefinedNames,
    }
  );
}

function openQuoteProblem(text: string, quote: string): FilledText {
  const name = quote === '"' ? 'double' : 'single';
  const reason = `unexpected end of statement while looking for matching ${name}-quote`;
  return cannotProcess(text, reason);
}

function cannotProcess(text: string, reason: string): FilledText & { kind: 'wrong' } {
  return { kind: 'wrong', message: `failed to process ${JSON.stringify(text)}: ${reason}` };
}

/** Inside quotes, only the same mark again ends them. The other one is plain text. */
function isQuoteMark(character: string, openQuote: string | null): boolean {
  return openQuote === null ? character === '"' || character === "'" : character === openQuote;
}

const VARIABLE = /^\$(?:([A-Za-z_]\w*)|\{([A-Za-z_]\w*)(?:(:?[-+])([^}]*))?\})/;

/** What is wrong with the "${...}" at the start of "rest", if anything. */
function findProblem(rest: string, text: string): Filling['problem'] {
  if (!rest.startsWith('${') || VARIABLE.exec(rest)?.[2] !== undefined) {
    return null;
  }
  if (rest === '${') {
    return cannotProcess(text, "syntax error: missing '}'");
  }
  if (/^\$\{\w+$/.test(rest)) {
    // Docker prints the missing letter as this sign.
    return cannotProcess(text, 'unsupported modifier (\uFFFD) in substitution');
  }
  return { kind: 'unsupported', what: `"${rest.split('}', 1)[0] ?? rest}}" in a Dockerfile` };
}

/** Adds the value of the variable at the start of "rest". Returns how much text it took. */
function fillOne(
  rest: string,
  readVariable: ReadVariable,
  filling: Filling,
  keepsUnset: boolean,
): number {
  const match = VARIABLE.exec(rest);
  if (match === null) {
    filling.text += '$';
    return 1;
  }
  const [whole, plainName, nameInBraces, operator, word = ''] = match;
  const name = plainName ?? nameInBraces ?? '';
  const value = readVariable(name);
  if (keepsUnset && value === undefined) {
    filling.text += whole;
    return whole.length;
  }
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
