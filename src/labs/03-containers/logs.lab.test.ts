import { solveLab } from '../solve-lab';
import { lab } from './logs.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of reading logs', () => {
  it('starts with three stopped containers, of which one failed', () => {
    const machine = lab.createStartingMachine(NOW_MS);
    expect(
      Object.values(machine.containers).map(({ name, status, exitCode }) => [
        name,
        status,
        exitCode,
      ]),
    ).toEqual([
      ['backup', 'exited', 0],
      ['report', 'exited', 1],
      ['cleanup', 'exited', 0],
    ]);
  });

  it('can be done with the last line of the log, a pipe and the long commands', () => {
    expect(
      solveWith(
        'docker container logs --tail 1 report',
        'echo "/data/prices.txt" | cat > missing.txt',
        'docker container rm -f report',
      ),
    ).toEqual(['remove-failed', 'write-name']);
  });

  it('does not take the whole log or another name for an answer', () => {
    expect(solveWith('echo cannot open prices.txt > missing.txt')).toEqual([]);
    expect(solveWith('echo prices > missing.txt')).toEqual([]);
  });

  it('wants the other two containers to stay', () => {
    expect(solveWith('docker container prune -f')).toEqual([]);
  });
});
