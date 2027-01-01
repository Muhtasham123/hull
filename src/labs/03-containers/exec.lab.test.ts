import { solveLab } from '../solve-lab';
import { lab } from './exec.lab';

const NOW_MS = Date.UTC(2027, 0, 1);
const PAGE = '/usr/share/nginx/html/index.html';

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of going inside', () => {
  it('can be done in another order and from the directory of the page', () => {
    expect(
      solveWith(
        'docker run --interactive --tty --name test alpine sh',
        'exit 3',
        'docker container exec -it web sh',
        'cd /usr/share/nginx/html',
        'echo Hello > index.html',
        'exit',
        'curl http://localhost:8080',
      ),
    ).toEqual(['change-page', 'see-page', 'shell-of-its-own']);
  });

  it('wants a request that came after the change', () => {
    expect(
      solveWith('curl localhost:8080', 'docker exec -it web sh', `echo Hello > ${PAGE}`, 'exit'),
    ).toEqual(['change-page']);
  });

  it('does not count a page on this computer, or a container without a shell to type in', () => {
    expect(
      solveWith('echo Hello > index.html', 'docker run --name test alpine', 'docker run -d alpine'),
    ).toEqual([]);
  });

  it('wants the shell of the new container to be left', () => {
    expect(solveWith('docker run -it --name test alpine')).toEqual([]);
  });
});
