import { findContainer } from '../read-machine';
import { solveLab } from '../solve-lab';
import { lab } from './limits-and-restarts.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of limits and restarts', () => {
  it('starts with two containers that have the same exit code for different reasons', () => {
    const machine = lab.createStartingMachine(NOW_MS);
    const [morning, evening] = ['morning', 'evening'].map((name) => findContainer(machine, name));

    expect(morning).toMatchObject({ status: 'exited', exitCode: 137, isOomKilled: false });
    expect(evening).toMatchObject({ status: 'exited', exitCode: 137, isOomKilled: true });
  });

  it('can be done in the background, and by changing a container that runs already', () => {
    expect(
      solveWith(
        'docker run -d --name site --memory 128m nginx:alpine',
        'docker update --restart unless-stopped site',
        "echo 'Evening.' > memory.txt",
        'docker run -d --name greedy --memory 32m alpine sh -c "tail /dev/zero"',
      ),
    ).toEqual(['prove', 'safe-site', 'watch']);
  });

  it('wants a container that the kernel ended, and not one killed by hand', () => {
    expect(
      solveWith('docker run -d --name greedy --memory 64m alpine sleep 600', 'docker kill greedy'),
    ).toEqual([]);
  });

  it('does not take the other container, or both', () => {
    expect(solveWith('echo morning > memory.txt')).toEqual([]);
    expect(solveWith('echo morning evening > memory.txt')).toEqual([]);
  });

  it('wants the rule that respects a stop by hand', () => {
    expect(
      solveWith('docker run -d --name site --memory 128m --restart always nginx:alpine'),
    ).toEqual([]);
  });
});
