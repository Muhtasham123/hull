import { solveLab } from '../solve-lab';
import { lab } from './tags-and-digests.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of names and tags', () => {
  it('can be done with full names and an image from docker run', () => {
    expect(
      solveWith(
        'docker run hello-world',
        'docker pull docker.io/library/nginx:alpine',
        'docker image tag docker.io/library/nginx:alpine my-web:v1',
        'docker image tag hello-world my-web:v1',
      ),
    ).toEqual(['move-name', 'second-name']);
  });

  it('wants both names on the same image first', () => {
    expect(solveWith('docker pull nginx:alpine', 'docker tag nginx:alpine my-web:v2')).toEqual([]);
    expect(solveWith('docker pull nginx:alpine', 'docker tag nginx:alpine my-web:v1')).toEqual([
      'second-name',
    ]);
  });
});
