import { findClosestWord } from './closest-word';
import type { CommandForm, InstructionContent } from './instruction';
import { readJsonWords } from './instruction-words';

/*
 * What reading one instruction can end with, and the answers several instructions share. The
 * error texts are those of docs/real-output/24-dockerfile-errors.md.
 */

export type InstructionReading =
  | { kind: 'content'; content: InstructionContent }
  | {
      kind: 'wrong';
      message: string;
      /** Docker puts "dockerfile parse error on line 2:" in front of most mistakes. */
      namesLine: boolean;
    }
  | { kind: 'unsupported'; what: string };

export function content(value: InstructionContent): InstructionReading {
  return { kind: 'content', content: value };
}

export function wrong(message: string, namesLine = true): InstructionReading {
  return { kind: 'wrong', message, namesLine };
}

export function unsupportedOption(keyword: string, name: string): InstructionReading {
  return { kind: 'unsupported', what: `${keyword} --${name} in a Dockerfile` };
}

export function unknownOption(name: string, known: readonly string[]): InstructionReading {
  const closest = findClosestWord(name, known);
  const question = closest === null ? '' : ` (did you mean ${closest}?)`;
  return wrong(`unknown flag: --${name}${question}`);
}

/** Only a list of texts in double quotes is the exec form. Anything else goes to the shell. */
export function readCommand(text: string): CommandForm {
  const words = readJsonWords(text);
  return words === null ? { kind: 'shell', line: text } : { kind: 'exec', words };
}
