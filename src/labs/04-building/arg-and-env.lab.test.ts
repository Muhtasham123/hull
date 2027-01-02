import { solveLab } from '../solve-lab';
import { lab } from './arg-and-env.lab';

const NOW_MS = Date.UTC(2027, 0, 1);
const BUILD_FIRST = 'docker build -t shop:1.0 shop';
const RUN = 'docker run -d -p 8080:3000 shop:2.0';
const CURL = 'curl localhost:8080';

function writeDockerfile(...settings: string[]): string {
  const lines = [
    'FROM node:24-alpine',
    ...settings,
    'WORKDIR /app',
    'COPY server.js .',
    'CMD ["node", "server.js"]',
  ];
  return `printf '%s\\n' ${lines.map((line) => `'${line}'`).join(' ')} > shop/Dockerfile`;
}

const GOOD_FILE = writeDockerfile('ARG VERSION=1.0', 'ENV SHOP_VERSION=$VERSION');

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of ARG and ENV', () => {
  it('takes one name for both, and another port', () => {
    expect(
      solveWith(
        writeDockerfile('ARG SHOP_VERSION=1.0', 'ENV SHOP_VERSION=${SHOP_VERSION}'),
        BUILD_FIRST,
        'docker build --build-arg SHOP_VERSION=2.0 -t shop:2.0 shop',
        'docker run -d -p 9000:3000 shop:2.0',
        'curl localhost:9000',
      ),
    ).toEqual(['chosen-version', 'default-version', 'see-version']);
  });

  it('does not accept the file as it was', () => {
    expect(solveWith(BUILD_FIRST)).toEqual([]);
    expect(solveWith('docker build --build-arg VERSION=2.0 -t shop:2.0 shop', RUN, CURL)).toEqual(
      [],
    );
  });

  it('wants the version in the image, and not only in the build', () => {
    expect(
      solveWith(
        writeDockerfile('ARG SHOP_VERSION=1.0'),
        BUILD_FIRST,
        'docker build --build-arg SHOP_VERSION=2.0 -t shop:2.0 shop',
        RUN,
        CURL,
      ),
    ).toEqual([]);
  });

  it('wants the second version from the option, and not from the file or the container', () => {
    const second = writeDockerfile('ARG VERSION=2.0', 'ENV SHOP_VERSION=$VERSION');
    expect(
      solveWith(GOOD_FILE, BUILD_FIRST, second, 'docker build -t shop:2.0 shop', RUN, CURL),
    ).toEqual(['default-version']);
    expect(
      solveWith(
        GOOD_FILE,
        BUILD_FIRST,
        'docker run -d -p 8080:3000 -e SHOP_VERSION=2.0 shop:1.0',
        CURL,
      ),
    ).toEqual(['default-version']);
  });

  it('notices a wrong name in --build-arg', () => {
    expect(
      solveWith(
        GOOD_FILE,
        BUILD_FIRST,
        'docker build --build-arg VERSON=2.0 -t shop:2.0 shop',
        RUN,
        CURL,
      ),
    ).toEqual(['default-version']);
  });
});
