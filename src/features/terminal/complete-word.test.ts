import { arrangeInColumns, completeWord } from './complete-word';
import type { EditedLine } from './line-editor';

function typed(text: string): EditedLine {
  return { text, cursor: text.length, recall: null };
}

describe('completeWord', () => {
  it('types the only suggestion and a space', () => {
    const completion = { wordStart: 7, candidates: ['images'], sharedStart: 'images' };
    expect(completeWord(typed('docker im'), completion)).toEqual({
      kind: 'typed',
      line: typed('docker images '),
    });
  });

  it('types no space after a folder', () => {
    const completion = { wordStart: 3, candidates: ['docs/'], sharedStart: 'docs/' };
    expect(completeWord(typed('cd d'), completion)).toEqual({
      kind: 'typed',
      line: typed('cd docs/'),
    });
  });

  it('types what several suggestions share, and then lists them', () => {
    const completion = { wordStart: 7, candidates: ['start', 'stats'], sharedStart: 'sta' };
    expect(completeWord(typed('docker s'), completion)).toEqual({
      kind: 'typed',
      line: typed('docker sta'),
    });
    expect(completeWord(typed('docker sta'), completion)).toEqual({
      kind: 'choices',
      names: ['start', 'stats'],
    });
  });

  it('keeps what stands after the cursor', () => {
    const line = { text: 'docker im --all', cursor: 9, recall: null };
    const completion = { wordStart: 7, candidates: ['image/'], sharedStart: 'image/' };
    expect(completeWord(line, completion)).toMatchObject({ line: { text: 'docker image/ --all' } });
  });

  it('lists only the last part of a path', () => {
    const candidates = ['docs/a.txt', 'docs/b/'];
    const completion = { wordStart: 4, candidates, sharedStart: 'docs/' };
    expect(completeWord(typed('cat docs/'), completion)).toEqual({
      kind: 'choices',
      names: ['a.txt', 'b/'],
    });
  });

  it('does nothing without a suggestion', () => {
    const completion = { wordStart: 0, candidates: [], sharedStart: 'zz' };
    expect(completeWord(typed('zz'), completion)).toEqual({ kind: 'nothing' });
  });
});

describe('arrangeInColumns', () => {
  it('sorts downwards and fits the width', () => {
    expect(arrangeInColumns(['a', 'b', 'c', 'd', 'e'], 6)).toEqual(['a  d', 'b  e', 'c']);
    expect(arrangeInColumns(['start', 'stats'], 5)).toEqual(['start', 'stats']);
  });
});
