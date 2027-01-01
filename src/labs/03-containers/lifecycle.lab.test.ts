import { solveLab } from '../solve-lab';
import { lab } from './lifecycle.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of the life of a container', () => {
  it('can be done with the longer names of the commands', () => {
    expect(
      solveWith(
        'docker pull nginx:alpine',
        'docker container create --name=box nginx:alpine',
        'docker container start box',
        'docker kill box',
        'docker container prune -f',
      ),
    ).toEqual(['create', 'remove', 'start', 'stop']);
  });

  it('wants a container that was made without starting it', () => {
    expect(solveWith('docker run -d --name box nginx:alpine')).toEqual(['start']);
    // This one exists as "Created" because its start failed.
    expect(solveWith('docker run --name box alpine nosuch')).toEqual([]);
  });

  it('does not count a container that was never there as removed', () => {
    expect(solveWith('docker create --name other nginx:alpine', 'docker rm other')).toEqual([]);
    expect(solveWith('docker rm box')).toEqual([]);
  });

  it('keeps the container when docker refuses to remove it', () => {
    expect(
      solveWith('docker create --name box nginx:alpine', 'docker start box', 'docker rm box'),
    ).toEqual(['create', 'start']);
  });
});
