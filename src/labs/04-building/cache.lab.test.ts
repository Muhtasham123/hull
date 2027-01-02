import { solveLab } from '../solve-lab';
import { lab } from './cache.lab';

const NOW_MS = Date.UTC(2027, 0, 1);
const BUILD = 'docker build -t shop shop';
const CHANGE_CODE = 'echo "// new code" >> shop/server.js';

function writeDockerfile(...steps: string[]): string {
  const lines = ['FROM node:24-alpine', 'WORKDIR /app', ...steps, 'CMD ["node", "server.js"]'];
  return `printf '%s\\n' ${lines.map((line) => `'${line}'`).join(' ')} > shop/Dockerfile`;
}

const GOOD_ORDER = writeDockerfile('COPY package.json .', 'RUN npm install', 'COPY . .');

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of the build cache', () => {
  it('can be done with other lines, another folder and another tag for each build', () => {
    expect(
      solveWith(
        'cd shop',
        "printf '%s\\n' 'FROM node:24-alpine' 'WORKDIR /srv/shop' 'ENV NODE_ENV=production' 'COPY package*.json ./' 'RUN npm install' 'EXPOSE 3000' 'COPY server.js ./' 'CMD [\"node\", \"server.js\"]' > Dockerfile",
        'docker build -t shop:1 .',
        'echo "// new code" >> server.js',
        'docker build -t shop:2 .',
      ),
    ).toEqual(['one-layer', 'order']);
  });

  it('can be done after trying the bad order, and after a build without the cache', () => {
    expect(
      solveWith(
        BUILD,
        CHANGE_CODE,
        BUILD,
        GOOD_ORDER,
        'docker build --no-cache -t shop shop',
        CHANGE_CODE,
        BUILD,
      ),
    ).toEqual(['one-layer', 'order']);
  });

  it('does not accept the bad order', () => {
    expect(solveWith(BUILD, CHANGE_CODE, BUILD)).toEqual([]);
    const copiesTwice = writeDockerfile('COPY . .', 'RUN npm install', 'COPY . .');
    expect(solveWith(copiesTwice, BUILD, CHANGE_CODE, BUILD)).toEqual([]);
  });

  it('does not accept an image without the packages', () => {
    const installsNothing = writeDockerfile('COPY package.json .', 'COPY . .');
    expect(solveWith(installsNothing, BUILD, CHANGE_CODE, BUILD)).toEqual([]);
  });

  it('wants a change of the code between the builds', () => {
    expect(solveWith(GOOD_ORDER, BUILD, BUILD)).toEqual(['order']);
    // COPY . . takes the Dockerfile too, so its layer is new here, but the code is not.
    expect(solveWith(GOOD_ORDER, BUILD, 'echo "# note" >> shop/Dockerfile', BUILD)).toEqual([
      'order',
    ]);
    expect(solveWith(BUILD, CHANGE_CODE, GOOD_ORDER, BUILD)).toEqual(['order']);
  });

  it('wants the cache to be used', () => {
    expect(
      solveWith(GOOD_ORDER, BUILD, CHANGE_CODE, 'docker build --no-cache -t shop shop'),
    ).toEqual(['order']);
  });

  it('is not done by the example of the lesson, whatever its name', () => {
    const buildHello = 'docker build -t shop hello';
    const changeHello = 'echo "// new code" >> hello/server.js';
    expect(solveWith(buildHello, changeHello, buildHello)).toEqual([]);
  });
});
