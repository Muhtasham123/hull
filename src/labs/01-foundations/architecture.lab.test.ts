import { solveLab } from '../solve-lab';
import { lab } from './architecture.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of how Docker is built', () => {
  it.each([
    ['docker info', 'docker image pull redis:latest'],
    ['docker system info', 'docker run -d redis'],
    ['docker version | grep Version', 'docker create redis'],
  ])('can be done with other commands: %s, %s', (...lines) => {
    expect(solveWith(...lines)).toEqual(['both-versions', 'fetched-image']);
  });

  it('does not count what only the client answers, or a mistake', () => {
    expect(solveWith('docker --version', 'docker verison')).toEqual([]);
    expect(solveWith('docker pull rediss', 'docker pull alpine')).toEqual([]);
  });
});
