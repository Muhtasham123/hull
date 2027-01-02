import { solveLab } from '../solve-lab';
import { lab } from './best-practices.lab';

const NOW_MS = Date.UTC(2027, 0, 1);
const BUILD = 'docker build -t shop shop';
const START = 'CMD ["node", "server.js"]';
const IGNORE = "printf 'node_modules\\n.env\\n' > shop/.dockerignore";
const RUN_AND_LOOK = ['docker run -d -p 8080:3000 shop:1.0', 'curl localhost:8080'];

function writeDockerfile(...lines: string[]): string {
  return `printf '%s\\n' ${lines.map((line) => `'${line}'`).join(' ')} > shop/Dockerfile`;
}

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

const SLIM = 'FROM node:24-slim';
const ALPINE = 'FROM node:24-alpine';
const FOLDER = 'WORKDIR /app';

describe('the lab of good Dockerfiles', () => {
  it('has no point done by the poor Dockerfile', () => {
    expect(solveWith(BUILD, 'docker build -t shop:1.0 shop', ...RUN_AND_LOOK)).toEqual([]);
  });

  it('notices each point alone', () => {
    const poor = ['COPY . .', 'RUN npm install'];
    expect(solveWith(writeDockerfile(ALPINE, FOLDER, ...poor, START), BUILD)).toEqual([
      'small-base',
    ]);
    const ordered = ['COPY package.json .', 'RUN npm install', 'COPY . .'];
    expect(solveWith(writeDockerfile(SLIM, FOLDER, ...ordered, START), BUILD)).toEqual([
      'good-order',
    ]);
    expect(solveWith(IGNORE, BUILD)).toEqual(['private-files']);
    expect(solveWith(writeDockerfile(SLIM, FOLDER, ...poor, 'USER node', START), BUILD)).toEqual([
      'own-user',
    ]);
  });

  it('takes a folder that belongs to the user, and the number of the user', () => {
    expect(
      solveWith(
        IGNORE,
        writeDockerfile(
          ALPINE,
          'WORKDIR /srv/shop',
          'COPY package*.json ./',
          'RUN npm install',
          'COPY server.js ./',
          'USER 1000',
          START,
        ),
        'docker build -t shop:1.0 shop',
        ...RUN_AND_LOOK,
      ),
    ).toEqual(['all-together', 'good-order', 'own-user', 'private-files', 'small-base']);
  });

  it('wants all points in one image, with a fixed tag', () => {
    const good = [ALPINE, FOLDER, 'COPY package.json .', 'RUN npm install', 'COPY . .'];
    const four = ['good-order', 'own-user', 'private-files', 'small-base'];
    const latest = ['docker run -d -p 8080:3000 shop', 'curl localhost:8080'];
    expect(
      solveWith(IGNORE, writeDockerfile(...good, 'USER node', START), BUILD, ...latest),
    ).toEqual(four);
    expect(
      solveWith(
        IGNORE,
        writeDockerfile(...good, 'USER root', START),
        'docker build -t shop:1.0 shop',
        ...RUN_AND_LOOK,
      ),
    ).toEqual(['good-order', 'private-files', 'small-base']);
  });

  it('is not done by the example of the lesson', () => {
    expect(solveWith('docker build -t shop:1.0 good', ...RUN_AND_LOOK)).toEqual([]);
  });
});
