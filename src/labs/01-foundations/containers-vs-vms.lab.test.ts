import { solveLab } from '../solve-lab';
import { lab } from './containers-vs-vms.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of containers and virtual machines', () => {
  it('can be done with other options, images and commands', () => {
    expect(
      solveWith(
        'uname -r',
        'docker container run --rm alpine:latest uname -sr',
        'docker create --name other nginx uname -r',
        'docker start -a other',
      ),
    ).toEqual(['computer-kernel', 'container-kernel', 'other-image']);
  });

  it('can be done from a shell inside the containers', () => {
    expect(solveWith('docker run -it alpine', 'uname -r')).toEqual(['container-kernel']);
    expect(solveWith('docker run -it ubuntu', 'uname -a')).toEqual(['other-image']);
  });

  it('does not take the answer of one place for another', () => {
    expect(solveWith('uname -r', 'docker run -it ubuntu')).toEqual(['computer-kernel']);
    expect(solveWith('docker run -it alpine', 'uname -r', 'exit')).toEqual(['container-kernel']);
  });

  it('does not count an answer without the version, or a mistake', () => {
    expect(solveWith('uname', 'docker run alpine uname')).toEqual([]);
    expect(solveWith('docker run uname -a', 'uname -x', 'docker pull alpine')).toEqual([]);
  });
});
