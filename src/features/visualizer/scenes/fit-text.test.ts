// @vitest-environment node
import { fitText, measureText } from './fit-text';

describe('fitText', () => {
  it('leaves text alone that has room', () => {
    expect(fitText('web', measureText('web'))).toBe('web');
  });

  it('cuts a long name in the middle, so that its start and end stay readable', () => {
    expect(fitText('inspiring_mestorf', measureText('123456789'))).toBe('insp…torf');
  });

  it('never gets wider than the room', () => {
    for (let letters = 1; letters < 20; letters += 1) {
      const room = letters * measureText('x') + 1;
      expect(measureText(fitText('a-very-long-container-name', room))).toBeLessThanOrEqual(room);
    }
  });
});
