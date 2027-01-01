import { solveLab } from '../solve-lab';
import { lab } from './image-vs-container.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of images and containers', () => {
  it('can be done with the container of the lesson, and by making and starting one', () => {
    expect(
      solveWith(
        'docker run --name first alpine touch /note.txt',
        'docker run alpine ls /',
        'docker create --name third alpine touch /lab.txt',
        'docker start third',
      ),
    ).toEqual(['own-file', 'third-container', 'two-containers']);
  });

  it('does not count containers that were removed or never ran', () => {
    expect(solveWith('docker run --rm alpine', 'docker run --rm alpine')).toEqual([]);
    expect(solveWith('docker create alpine', 'docker create alpine')).toEqual([]);
  });

  it('wants the same image for all of them', () => {
    expect(solveWith('docker run alpine', 'docker run --name third busybox')).toEqual([]);
  });

  it('wants the file in exactly one container', () => {
    const makeFile = 'docker run alpine touch /lab.txt';
    expect(solveWith(makeFile, makeFile)).toEqual(['two-containers']);
    expect(solveWith(makeFile, 'docker run alpine')).toEqual(['own-file', 'two-containers']);
  });
});
