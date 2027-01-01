import { solveLab } from '../solve-lab';
import { lab } from './detached.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of the background', () => {
  it('can be done by making the containers first and starting them later', () => {
    expect(
      solveWith(
        'docker create --name site nginx:alpine',
        'docker create --name site2 nginx:alpine',
        'docker start site site2',
        'docker run -d --name helper ubuntu tail -f /dev/null',
      ),
    ).toEqual(['background', 'keep-ubuntu', 'second']);
  });

  it('does not count a container that still holds the shell', () => {
    expect(solveWith('docker run --name site nginx:alpine')).toEqual([]);
  });

  it('wants both web servers at the same time', () => {
    expect(
      solveWith(
        'docker run -d --name site nginx:alpine',
        'docker stop site',
        'docker run -d --name site2 nginx:alpine',
      ),
    ).toEqual(['background']);
  });

  it('wants a helper that stays, which ubuntu alone does not', () => {
    expect(solveWith('docker run -d --name helper ubuntu')).toEqual([]);
    expect(solveWith('docker run -d --name helper alpine sleep 600')).toEqual([]);
  });
});
