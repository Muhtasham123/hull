/** Docker suggests a word only when fewer than this many letters have to change. */
const TOO_MANY_CHANGES = 3;

/** The word Docker means with "did you mean", or null when none is close enough. */
export function findClosestWord(typed: string, words: readonly string[]): string | null {
  let closest: string | null = null;
  let fewestChanges = TOO_MANY_CHANGES;
  for (const word of words) {
    const changes = countChanges(typed.toLowerCase(), word.toLowerCase());
    if (changes < fewestChanges) {
      closest = word;
      fewestChanges = changes;
    }
  }
  return closest;
}

/** How many letters must be added, removed or replaced to turn one word into the other. */
function countChanges(from: string, to: string): number {
  let previousRow = Array.from({ length: to.length + 1 }, (_, column) => column);
  for (let row = 1; row <= from.length; row += 1) {
    const currentRow = [row];
    for (let column = 1; column <= to.length; column += 1) {
      const isSameLetter = from[row - 1] === to[column - 1];
      const replaced = (previousRow[column - 1] ?? 0) + (isSameLetter ? 0 : 1);
      const removed = (previousRow[column] ?? 0) + 1;
      const added = (currentRow[column - 1] ?? 0) + 1;
      currentRow.push(Math.min(replaced, removed, added));
    }
    previousRow = currentRow;
  }
  return previousRow[to.length] ?? 0;
}
