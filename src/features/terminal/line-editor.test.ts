import { deletePart, EMPTY_LINE, insertText, moveCursor, recallLine } from './line-editor';
import type { EditedLine } from './line-editor';

/** A line with "|" where the cursor is. */
function lineOf(shown: string): EditedLine {
  const cursor = shown.indexOf('|');
  return { text: shown.replace('|', ''), cursor, recall: null };
}

function show(line: EditedLine): string {
  return `${line.text.slice(0, line.cursor)}|${line.text.slice(line.cursor)}`;
}

describe('typing', () => {
  it('puts text at the cursor', () => {
    expect(show(insertText(EMPTY_LINE, 'ls'))).toBe('ls|');
    expect(show(insertText(lineOf('docker |web'), 'stop '))).toBe('docker stop |web');
  });

  it('does not change the line it was given', () => {
    const line = lineOf('docker| ps');
    insertText(line, 'x');
    deletePart(line, 'to-start');
    expect(show(line)).toBe('docker| ps');
  });
});

describe('moving', () => {
  it.each([
    ['docker |ps', 'left', 'docker| ps'],
    ['docker| ps', 'right', 'docker |ps'],
    ['|ps', 'left', '|ps'],
    ['ps|', 'right', 'ps|'],
    ['docker |ps', 'start', '|docker ps'],
    ['docker |ps', 'end', 'docker ps|'],
    ['docker pull nginx:alpine|', 'word-left', 'docker pull nginx:|alpine'],
    ['docker pull |nginx:alpine', 'word-left', 'docker |pull nginx:alpine'],
    ['docker| pull nginx', 'word-right', 'docker pull| nginx'],
    ['echo 🐳|', 'left', 'echo |🐳'],
    ['echo |🐳', 'right', 'echo 🐳|'],
  ] as const)('%s %s gives %s', (before, to, after) => {
    expect(show(moveCursor(lineOf(before), to))).toBe(after);
  });
});

describe('deleting', () => {
  it.each([
    ['docker p|s', 'character-before', 'docker |s'],
    ['|ps', 'character-before', '|ps'],
    ['docker |ps', 'character-after', 'docker |s'],
    ['ps|', 'character-after', 'ps|'],
    ['docker |ps', 'to-start', '|ps'],
    ['docker |ps', 'to-end', 'docker |'],
    ['docker pull nginx:alpine|', 'word-before', 'docker pull |'],
    ['docker pull  |', 'word-before', 'docker |'],
    ['docker pu|ll', 'word-before', 'docker |ll'],
    ['|', 'word-before', '|'],
  ] as const)('%s %s gives %s', (before, what, after) => {
    expect(show(deletePart(lineOf(before), what))).toBe(after);
  });
});

describe('history', () => {
  const history = ['docker ps', 'docker images'];

  it('walks back to the oldest line and stops there', () => {
    const once = recallLine(EMPTY_LINE, history, 'older');
    const twice = recallLine(once, history, 'older');
    expect(show(once)).toBe('docker images|');
    expect(show(twice)).toBe('docker ps|');
    expect(recallLine(twice, history, 'older')).toEqual(twice);
  });

  it('brings back what was being typed', () => {
    const typed = lineOf('docker r|');
    const recalled = recallLine(typed, history, 'older');
    expect(show(recallLine(recalled, history, 'newer'))).toBe('docker r|');
  });

  it('does nothing on Down without a recalled line, or without history', () => {
    const typed = lineOf('ls|');
    expect(recallLine(typed, history, 'newer')).toEqual(typed);
    expect(recallLine(typed, [], 'older')).toEqual(typed);
  });
});
