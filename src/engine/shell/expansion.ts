import type { Word, WordPart } from './tokenizer';

/*
 * Turns parsed words into the plain strings a command receives, as Bash does:
 * variables, ~ and $(...) are filled in, and unquoted results are split on spaces.
 */

export interface ExpansionContext {
  /** The value of a variable, or undefined when it is not set. */
  readVariable: (name: string) => string | undefined;
  homeDirectory: string;
  /** Runs the command inside $(...) and returns what it printed on stdout. */
  substitute: (source: string) => string;
}

const FIELD_SEPARATORS = /[ \t\n]+/;

/** Expands every word. One word may become several strings, or none. */
export function expandWords(words: readonly Word[], context: ExpansionContext): string[] {
  return words.flatMap((word) => expandWord(word, context));
}

/** Expands a word that must stay one string, such as a file name after ">". */
export function expandWordToText(word: Word, context: ExpansionContext): string {
  return expandWord(word, context).join(' ');
}

function expandWord(word: Word, context: ExpansionContext): string[] {
  const fields = new FieldCollector();
  for (const part of word.parts) {
    addPart(fields, part, context);
  }
  return fields.finish();
}

function addPart(fields: FieldCollector, part: WordPart, context: ExpansionContext): void {
  switch (part.kind) {
    case 'text':
      fields.appendText(part.text);
      return;
    case 'tilde':
      fields.appendText(context.homeDirectory);
      return;
    case 'variable':
      addExpansion(fields, context.readVariable(part.name) ?? '', part.isQuoted);
      return;
    case 'substitution':
      addExpansion(fields, removeTrailingNewlines(context.substitute(part.source)), part.isQuoted);
      return;
  }
}

function addExpansion(fields: FieldCollector, value: string, isQuoted: boolean): void {
  if (isQuoted) {
    fields.appendText(value);
    return;
  }
  fields.appendSplit(value);
}

/** Bash drops every newline at the end of $(...) output, so "$(cat file)" has none. */
function removeTrailingNewlines(text: string): string {
  return text.replace(/\n+$/, '');
}

/**
 * Builds the strings of one word. A quoted empty string still makes a field,
 * while an unquoted empty variable makes nothing, exactly as in Bash.
 */
class FieldCollector {
  private readonly fields: string[] = [];
  private current: string | null = null;

  appendText(text: string): void {
    this.current = (this.current ?? '') + text;
  }

  appendSplit(value: string): void {
    const pieces = value.split(FIELD_SEPARATORS);
    pieces.forEach((piece, index) => {
      if (index > 0) {
        this.endField();
      }
      if (piece !== '') {
        this.current = (this.current ?? '') + piece;
      }
    });
  }

  finish(): string[] {
    this.endField();
    return this.fields;
  }

  private endField(): void {
    if (this.current !== null) {
      this.fields.push(this.current);
    }
    this.current = null;
  }
}
