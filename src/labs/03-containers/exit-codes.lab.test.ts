import { findContainer } from '../read-machine';
import { solveLab } from '../solve-lab';
import { lab } from './exit-codes.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of four broken containers', () => {
  it('starts with four containers that are broken in four ways', () => {
    const machine = lab.createStartingMachine(NOW_MS);
    const states = ['prices', 'hello', 'shop', 'timer'].map((name) => {
      const container = findContainer(machine, name);
      return [name, container?.status, container?.exitCode];
    });

    expect(states).toEqual([
      ['prices', 'exited', 1],
      ['hello', 'created', 127],
      ['shop', 'exited', 1],
      ['timer', 'exited', 137],
    ]);
  });

  it('accepts other spellings, in another order', () => {
    expect(
      solveWith(
        'echo timer = KILLED > causes.txt',
        "echo 'Shop: config is wrong' >> causes.txt",
        'echo hello typo >> causes.txt',
        'echo prices - missing-file >> causes.txt',
      ),
    ).toEqual(['hello', 'prices', 'shop', 'timer']);
  });

  it('does not accept the cause of another container', () => {
    expect(
      solveWith(
        "echo 'prices: ended by force' > causes.txt",
        "echo 'hello: missing file' >> causes.txt",
        "echo 'shop: mistyped program' >> causes.txt",
        "echo 'timer: broken configuration' >> causes.txt",
      ),
    ).toEqual([]);
  });

  it('does not accept a line with every cause', () => {
    expect(
      solveWith(
        "echo 'prices: missing file, mistyped program, broken configuration, ended by force' > causes.txt",
      ),
    ).toEqual([]);
  });

  it('takes the newest line about a container', () => {
    expect(
      solveWith(
        "echo 'timer: missing file' > causes.txt",
        "echo 'timer: ended by force' >> causes.txt",
      ),
    ).toEqual(['timer']);
  });
});
