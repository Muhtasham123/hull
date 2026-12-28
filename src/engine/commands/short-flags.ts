/**
 * Reads the one-letter options of a shell program, such as "-la" for "ls". Anything
 * else that starts with a dash is reported, so the command can say it is not supported
 * instead of guessing what the real program would print.
 */
export interface ShortFlags {
  flags: ReadonlySet<string>;
  operands: string[];
  /** The first option word that is not one of the allowed letters, or null. */
  unknownOption: string | null;
}

export function readShortFlags(words: readonly string[], allowedLetters: string): ShortFlags {
  const flags = new Set<string>();
  const operands: string[] = [];
  let unknownOption: string | null = null;
  let hasEndOfOptions = false;

  for (const word of words) {
    if (hasEndOfOptions || !isOptionWord(word)) {
      operands.push(word);
      continue;
    }
    if (word === '--') {
      hasEndOfOptions = true;
      continue;
    }
    const letters = word.slice(1);
    const isKnown =
      !word.startsWith('--') && [...letters].every((letter) => allowedLetters.includes(letter));
    if (!isKnown) {
      unknownOption ??= word;
      continue;
    }
    for (const letter of letters) {
      flags.add(letter);
    }
  }
  return { flags, operands, unknownOption };
}

/** "-" alone means stdin to many programs, so it is an operand, not an option. */
function isOptionWord(word: string): boolean {
  return word.startsWith('-') && word !== '-';
}
