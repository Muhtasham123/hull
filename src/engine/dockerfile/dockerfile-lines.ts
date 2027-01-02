/*
 * The first half of reading a Dockerfile: from its text to instructions with their line
 * numbers. A backslash at the end of a line joins it with the next one, and comments and
 * empty lines are skipped, also in the middle of a joined instruction.
 */

export interface RawInstruction {
  /** In capitals, such as "RUN", however it was written. */
  keyword: string;
  /** As it was written, such as "run", for messages and for the check of its case. */
  typedKeyword: string;
  /** Everything after the keyword, with the joined lines on one line. */
  rest: string;
  /** The first and last line of the instruction. The first line of the file is 1. */
  startLine: number;
  endLine: number;
}

const COMMENT = /^\s*#/;
const CONTINUES = /\\[ \t]*$/;

export function splitInstructions(text: string): RawInstruction[] {
  const lines = text.replaceAll('\r\n', '\n').split('\n');
  const instructions: RawInstruction[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? '';
    if (line.trim() === '' || COMMENT.test(line)) {
      index += 1;
      continue;
    }
    const joined = joinContinuedLines(lines, index);
    instructions.push(toInstruction(joined.text, index + 1, joined.lastIndex + 1));
    index = joined.lastIndex + 1;
  }
  return instructions;
}

function joinContinuedLines(
  lines: readonly string[],
  firstIndex: number,
): { text: string; lastIndex: number } {
  let text = '';
  let lastIndex = firstIndex;
  for (let index = firstIndex; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const isSkipped = index > firstIndex && (line.trim() === '' || COMMENT.test(line));
    if (isSkipped) {
      continue;
    }
    lastIndex = index;
    if (!CONTINUES.test(line)) {
      return { text: text + line, lastIndex };
    }
    text += line.replace(CONTINUES, '');
  }
  return { text, lastIndex };
}

function toInstruction(text: string, startLine: number, endLine: number): RawInstruction {
  const trimmed = text.trim();
  const [typedKeyword = ''] = trimmed.split(/\s/, 1);
  return {
    keyword: typedKeyword.toUpperCase(),
    typedKeyword,
    rest: trimmed.slice(typedKeyword.length).trim(),
    startLine,
    endLine,
  };
}
