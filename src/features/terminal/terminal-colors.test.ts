import type { PromptPart } from '@/engine';
import { ACCENT_COLOR_NUMBER, colorOutput, colorPrompt } from './terminal-colors';
import { readTerminalLook } from './terminal-theme';

const PARTS: PromptPart[] = [
  { kind: 'user', text: 'root@box' },
  { kind: 'sign', text: '#' },
];

describe('colorOutput', () => {
  it('leaves normal output alone and colors errors', () => {
    expect(colorOutput('fine', 'normal')).toBe('fine');
    expect(colorOutput('bad', 'error')).toBe('\u001b[31mbad\u001b[0m');
    expect(colorOutput('', 'error')).toBe('');
  });
});

describe('colorPrompt', () => {
  it('gives the user part the container color inside a container', () => {
    expect(colorPrompt(PARTS, true)).toContain('\u001b[36mroot@box');
    expect(colorPrompt(PARTS, false)).not.toContain('\u001b[36mroot@box');
  });
});

describe('readTerminalLook', () => {
  it('reads every color from the CSS variables', () => {
    document.documentElement.style.setProperty('--color-error', ' tomato ');
    document.documentElement.style.setProperty('--color-accent', 'lime');
    const { theme } = readTerminalLook(document.documentElement);

    expect(theme.red).toBe('tomato');
    expect(theme.cursor).toBe('lime');
    expect(theme.extendedAnsi?.[ACCENT_COLOR_NUMBER - 16]).toBe('lime');
    document.documentElement.removeAttribute('style');
  });
});
