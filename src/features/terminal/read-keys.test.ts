import { readKeys } from './read-keys';

const ESCAPE = '\u001b';

describe('readKeys', () => {
  it('reads typed text, also when several keys arrive together', () => {
    expect(readKeys('docker')).toEqual([{ kind: 'text', text: 'docker' }]);
    expect(readKeys('ls\r')).toEqual([{ kind: 'text', text: 'ls' }, { kind: 'enter' }]);
  });

  it.each([
    ['\u0001', { kind: 'move', to: 'start' }],
    ['\u0005', { kind: 'move', to: 'end' }],
    ['\u0015', { kind: 'delete', what: 'to-start' }],
    ['\u000b', { kind: 'delete', what: 'to-end' }],
    ['\u0017', { kind: 'delete', what: 'word-before' }],
    ['\u000c', { kind: 'clear-screen' }],
    ['\u0003', { kind: 'interrupt' }],
    ['\u0004', { kind: 'end-of-input' }],
    ['\t', { kind: 'complete' }],
    ['\u007f', { kind: 'delete', what: 'character-before' }],
    [`${ESCAPE}[3~`, { kind: 'delete', what: 'character-after' }],
    [`${ESCAPE}[A`, { kind: 'history', direction: 'older' }],
    [`${ESCAPE}[B`, { kind: 'history', direction: 'newer' }],
    [`${ESCAPE}[C`, { kind: 'move', to: 'right' }],
    [`${ESCAPE}[D`, { kind: 'move', to: 'left' }],
    [`${ESCAPE}[H`, { kind: 'move', to: 'start' }],
    [`${ESCAPE}[F`, { kind: 'move', to: 'end' }],
    [`${ESCAPE}OH`, { kind: 'move', to: 'start' }],
    [`${ESCAPE}OF`, { kind: 'move', to: 'end' }],
    [`${ESCAPE}[1;5D`, { kind: 'move', to: 'word-left' }],
  ])('names the key %j', (data, key) => {
    expect(readKeys(data)).toEqual([key]);
  });

  it('leaves out keys the shell has no use for', () => {
    expect(readKeys(ESCAPE)).toEqual([]);
    expect(readKeys(`${ESCAPE}[15~`)).toEqual([]);
    expect(readKeys('\u0000')).toEqual([]);
  });

  it('runs each pasted line and leaves the last one to be finished', () => {
    const pasted = `${ESCAPE}[200~docker pull nginx\r\ndocker ps\rdocker im${ESCAPE}[201~`;
    expect(readKeys(pasted)).toEqual([
      { kind: 'text', text: 'docker pull nginx' },
      { kind: 'enter' },
      { kind: 'text', text: 'docker ps' },
      { kind: 'enter' },
      { kind: 'text', text: 'docker im' },
    ]);
  });

  it('takes pasted tabs as spaces and drops pasted control codes', () => {
    expect(readKeys(`${ESCAPE}[200~a\tb\u0007c${ESCAPE}[201~`)).toEqual([
      { kind: 'text', text: 'a bc' },
    ]);
  });

  it('goes on with typed keys after a paste', () => {
    expect(readKeys(`${ESCAPE}[200~ls${ESCAPE}[201~\r`)).toEqual([
      { kind: 'text', text: 'ls' },
      { kind: 'enter' },
    ]);
  });
});
