import { solveLab } from '../solve-lab';
import { lab } from './ports.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of publishing ports', () => {
  it('starts with a container that has the port, and one that could not get it', () => {
    const machine = lab.createStartingMachine(NOW_MS);
    expect(Object.values(machine.containers).map(({ name, status }) => [name, status])).toEqual([
      ['shop', 'running'],
      ['blog', 'created'],
    ]);
  });

  it('can be done by renaming the old container and by letting Docker choose the port', () => {
    expect(
      solveWith(
        'curl -s http://127.0.0.1:8080/',
        'docker rename blog old-blog',
        'docker create --name blog --publish 127.0.0.1:9000:80 nginx:alpine',
        'docker start blog',
        'curl localhost:9000',
      ),
    ).toEqual(['reach-blog', 'reach-shop', 'start-blog']);
  });

  it('does not take the port away from the shop', () => {
    expect(solveWith('docker stop shop', 'docker start blog', 'curl localhost:8080')).toEqual([]);
  });

  it('wants a port that leads to the one nginx waits on', () => {
    expect(
      solveWith(
        'docker rm blog',
        'docker run -d --name blog -p 80:8081 nginx:alpine',
        'curl localhost:80',
      ),
    ).toEqual([]);
  });
});
