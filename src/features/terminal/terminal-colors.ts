import type { OutputTone, PromptPart } from '@/engine';

/*
 * Gives each piece of text one of the terminal's color numbers. Which real color a number
 * means is decided by terminal-theme.ts, from the tokens in src/styles/tokens.css.
 */

/** Two colors of the theme that are not among a terminal's 16, on the first free numbers. */
export const MUTED_COLOR_NUMBER = 16;
export const ACCENT_COLOR_NUMBER = 17;

const RESET = '\u001b[0m';
const RED = '\u001b[31m';
const GREEN = '\u001b[32m';
const YELLOW = '\u001b[33m';
const BLUE = '\u001b[34m';
const CYAN = '\u001b[36m';
const BRIGHT_BLACK = '\u001b[90m';
const MUTED = `\u001b[38;5;${String(MUTED_COLOR_NUMBER)}m`;
const ACCENT = `\u001b[38;5;${String(ACCENT_COLOR_NUMBER)}m`;

const TONE_STARTS: Readonly<Record<OutputTone, string>> = {
  normal: '',
  error: RED,
  dim: BRIGHT_BLACK,
  success: GREEN,
  warning: YELLOW,
  info: BLUE,
  hint: BLUE,
};

export function colorOutput(text: string, tone: OutputTone): string {
  const start = TONE_STARTS[tone];
  return start === '' || text === '' ? text : `${start}${text}${RESET}`;
}

const HOST_PROMPT_STARTS: Readonly<Record<PromptPart['kind'], string>> = {
  user: MUTED,
  directory: CYAN,
  sign: ACCENT,
  separator: MUTED,
};

/** Inside a container the user part has the container color, so it is obvious where you are. */
export function colorPrompt(parts: readonly PromptPart[], isInContainer: boolean): string {
  return parts
    .map((part) => {
      const start = isInContainer && part.kind === 'user' ? CYAN : HOST_PROMPT_STARTS[part.kind];
      return `${start}${part.text}${RESET}`;
    })
    .join('');
}
