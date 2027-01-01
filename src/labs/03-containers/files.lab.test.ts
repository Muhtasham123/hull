import { solveLab } from '../solve-lab';
import { lab } from './files.lab';

const NOW_MS = Date.UTC(2027, 0, 1);
const CONFIG = '/etc/nginx/conf.d/default.conf';
const HTML = '/usr/share/nginx/html';

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of copying files', () => {
  it('can be done with a stopped container, and through a copy with the old name', () => {
    expect(
      solveWith(
        'docker stop shop',
        "echo 'Hello' > index.html",
        `docker cp index.html shop:${HTML}/`,
        `docker cp shop:${CONFIG} .`,
        'mv default.conf shop.conf',
        'docker start shop',
        'curl localhost:8080',
      ),
    ).toEqual(['put-page', 'take-config']);
  });

  it('wants the new page to be sent, and not the old one', () => {
    expect(
      solveWith(
        "echo 'Hello' > index.html",
        'curl localhost:8080',
        `docker cp index.html shop:${HTML}/index.html`,
      ),
    ).toEqual([]);
  });

  it('does not take another file for the settings', () => {
    expect(solveWith("echo 'server' > shop.conf")).toEqual([]);
    expect(solveWith('docker cp shop:/etc/nginx/nginx.conf shop.conf')).toEqual([]);
  });
});
