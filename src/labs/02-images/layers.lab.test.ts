import { solveLab } from '../solve-lab';
import { lab } from './layers.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of the layers', () => {
  it('can be done with containers, in another order and with other images', () => {
    expect(
      solveWith(
        'docker run nginx:alpine ls /etc/nginx',
        'docker run alpine:3.24 ls /',
        'docker pull postgres:17-alpine',
        'docker pull alpine',
      ),
    ).toEqual(['first-pair', 'second-pair']);
  });

  it('does not take a similar name for a shared layer', () => {
    expect(solveWith('docker pull alpine', 'docker pull nginx:alpine')).toEqual([]);
    expect(solveWith('docker pull redis', 'docker pull redis:alpine')).toEqual([]);
  });

  it('wants two other images for the second pair', () => {
    expect(solveWith('docker pull alpine:3.24', 'docker pull nginx:alpine')).toEqual([
      'first-pair',
    ]);
  });
});
