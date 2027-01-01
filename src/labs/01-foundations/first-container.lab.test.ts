import { solveLab } from '../solve-lab';
import { lab } from './first-container.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)];
}

describe('the lab of the first container', () => {
  it.each([
    ['docker container run hello-world', 'docker run -d hello-world:latest'],
    ['docker pull hello-world', 'docker create hello-world', 'docker start $(docker ps -aq)'],
    ['docker run --rm hello-world'],
  ])('takes another route for the first task: %s', (...lines) => {
    expect(solveWith(...lines)).toContain('first-run');
  });

  it('takes another route for the second task', () => {
    expect(
      solveWith(
        'docker create --name one hello-world',
        'docker create --name two hello-world',
        'docker start one two',
      ),
    ).toEqual(['first-run', 'second-run']);
    expect(
      solveWith('docker run hello-world && docker run --name second hello-world'),
    ).toHaveLength(2);
  });

  it('does not count a download, another image or a mistake', () => {
    expect(solveWith('docker pull hello-world')).toEqual([]);
    expect(solveWith('docker create hello-world')).toEqual([]);
    expect(solveWith('docker run alpine echo hi', 'docker run hello-wrld')).toEqual([]);
  });

  it('does not count the same container twice', () => {
    expect(solveWith('docker run --name one hello-world', 'docker start one')).toEqual([
      'first-run',
    ]);
  });
});
