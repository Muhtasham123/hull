import { solveLab } from '../solve-lab';
import { lab } from './environment.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of settings through variables', () => {
  it('can be done with a file for the database, and with two options for the web server', () => {
    expect(
      solveWith(
        "echo 'POSTGRES_PASSWORD=long' > store.env",
        'docker rename store old-store',
        'docker run -d --name store --env-file store.env postgres:17-alpine',
        'docker run -d --name site -e SIZE=large -e COLOR=red nginx:alpine',
      ),
    ).toEqual(['fix-database', 'mix-settings']);
  });

  it('does not count a start without the variable', () => {
    expect(solveWith('docker start store')).toEqual([]);
    expect(
      solveWith(
        'docker rm store',
        'docker run -d --name store postgres:17-alpine -e POSTGRES_PASSWORD=secret',
      ),
    ).toEqual([]);
  });

  it('wants the other color without a change of the file', () => {
    expect(solveWith('docker run -d --name site --env-file site.env nginx:alpine')).toEqual([]);
    expect(
      solveWith(
        "echo 'COLOR=red' > site.env",
        "echo 'SIZE=large' >> site.env",
        'docker run -d --name site --env-file site.env nginx:alpine',
      ),
    ).toEqual([]);
  });
});
