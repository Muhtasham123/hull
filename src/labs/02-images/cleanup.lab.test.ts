import { solveLab } from '../solve-lab';
import { lab } from './cleanup.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of cleaning up', () => {
  it('starts with an image that a stopped container uses, and one without a name', () => {
    const machine = lab.createStartingMachine(NOW_MS);
    expect(Object.values(machine.containers).map(({ name, status }) => [name, status])).toEqual([
      ['old-site', 'exited'],
    ]);
    expect(
      Object.values(machine.images)
        .map(({ tags }) => tags.join())
        .sort(),
    ).toEqual(['', 'busybox:latest', 'hello-world:latest', 'nginx:alpine']);
  });

  it('can be done with the two prune commands', () => {
    expect(solveWith('docker container prune -f', 'docker image prune -a -f')).toEqual([
      'remove-container',
      'remove-image',
    ]);
  });

  it('refuses the image first, and does not mind the other images', () => {
    expect(solveWith('docker rmi nginx:alpine')).toEqual([]);
    expect(solveWith('docker image prune -f', 'docker rm old-site')).toEqual(['remove-container']);
  });
});
