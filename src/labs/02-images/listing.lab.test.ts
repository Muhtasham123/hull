import { solveLab } from '../solve-lab';
import { lab } from './listing.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of listing images', () => {
  it('can be done by writing the line itself into the file', () => {
    expect(
      solveWith(
        'docker image pull nginx:alpine',
        'docker image inspect nginx:alpine | grep tcp > ~/port.txt',
      ),
    ).toEqual(['get-image', 'write-port']);
  });

  it('does not count the whole answer, or another number', () => {
    const pull = 'docker pull nginx:alpine';
    expect(solveWith(pull, 'docker inspect nginx:alpine > port.txt')).toEqual(['get-image']);
    expect(solveWith(pull, 'echo 6379 > port.txt')).toEqual(['get-image']);
    expect(solveWith(pull, 'echo 8080 > port.txt')).toEqual(['get-image']);
  });
});
