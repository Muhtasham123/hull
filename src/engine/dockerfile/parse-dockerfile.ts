import { splitInstructions } from './dockerfile-lines';
import type { RawInstruction } from './dockerfile-lines';
import type { DockerfileReading, Instruction, SourceRange } from './instruction';
import { readInstruction } from './read-instruction';

/*
 * Reads a Dockerfile as Docker does: the first mistake ends the build before anything runs.
 * Compared with docs/real-output/24-dockerfile-errors.md.
 */

export function parseDockerfile(text: string): DockerfileReading {
  if (text.trim() === '') {
    return wrong('the Dockerfile cannot be empty', null);
  }
  if (/^#\s*escape\s*=/i.test(text)) {
    return { kind: 'unsupported', what: 'the "# escape" line in a Dockerfile' };
  }
  const rawInstructions = splitInstructions(text);
  if (rawInstructions.length === 0) {
    return wrong('file with no instructions', { startLine: 1, endLine: 1 });
  }
  return readAll(rawInstructions);
}

function readAll(rawInstructions: readonly RawInstruction[]): DockerfileReading {
  const instructions: Instruction[] = [];
  let hasStage = false;
  for (const raw of rawInstructions) {
    const reading = readInstruction(raw);
    const range = { startLine: raw.startLine, endLine: raw.endLine };
    if (reading.kind === 'wrong') {
      const place = reading.namesLine ? `dockerfile parse error on line ${raw.startLine}: ` : '';
      return wrong(`${place}${reading.message}`, range);
    }
    if (reading.kind === 'unsupported') {
      return reading;
    }
    const { content } = reading;
    hasStage ||= content.kind === 'from';
    if (!hasStage && content.kind !== 'arg') {
      return wrong('no build stage in current context', range);
    }
    const text = `${raw.keyword} ${raw.rest}`.trimEnd();
    instructions.push({ ...content, ...range, typedKeyword: raw.typedKeyword, text });
  }
  return { kind: 'read', instructions };
}

function wrong(message: string, range: SourceRange | null): DockerfileReading {
  return { kind: 'wrong', error: { message, range } };
}
