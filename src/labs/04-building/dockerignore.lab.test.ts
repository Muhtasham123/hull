import { solveLab } from '../solve-lab';
import { lab } from './dockerignore.lab';

const NOW_MS = Date.UTC(2027, 0, 1);
const BUILD = 'docker build -t shop shop';
const RUN = 'docker run -d -p 8080:3000 --env-file shop/.env shop';
const CURL = 'curl localhost:8080';

function ignore(...patterns: string[]): string {
  return `printf '%s\\n' ${patterns.map((pattern) => `'${pattern}'`).join(' ')} > shop/.dockerignore`;
}

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of .dockerignore', () => {
  it('can be done at once, with other patterns, another tag and another port', () => {
    expect(
      solveWith(
        ignore('**/node_modules', '.env*', '**/*.log'),
        'cd shop',
        'docker build -t shop:1.0 .',
        'docker run -d -p 9000:3000 --env-file .env shop:1.0',
        'curl localhost:9000',
      ),
    ).toEqual(['no-packages', 'no-private-files', 'settings-at-start']);
  });

  it('does not accept the folder as it was', () => {
    expect(solveWith(BUILD, RUN, CURL)).toEqual([]);
  });

  it('wants both private things left out', () => {
    expect(solveWith(ignore('node_modules', '.env'), BUILD, RUN, CURL)).toEqual(['no-packages']);
    expect(solveWith(ignore('node_modules', 'logs'), BUILD, RUN, CURL)).toEqual(['no-packages']);
    expect(solveWith(ignore('.env', 'logs'), BUILD, RUN, CURL)).toEqual([]);
  });

  it('wants the settings from the start of the container', () => {
    expect(
      solveWith(
        ignore('node_modules', '.env', 'logs'),
        BUILD,
        'docker run -d -p 8080:3000 shop',
        CURL,
      ),
    ).toEqual(['no-packages', 'no-private-files']);
  });

  it('is not done by the example of the lesson', () => {
    expect(
      solveWith("echo 'node_modules' > hello/.dockerignore", 'docker build -t shop hello'),
    ).toEqual([]);
  });
});
