import { solveLab } from '../solve-lab';
import { lab } from './shell-basics.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of the shell basics', () => {
  it('can be done from inside the folder and with other commands', () => {
    expect(
      solveWith(
        'mkdir -p ~/project && cd project',
        'docker version > all.txt',
        'grep Version all.txt > versions.txt',
        'cp all.txt notes.txt',
      ),
    ).toEqual(['file', 'filtered', 'folder']);
  });

  it('wants the folder in the home directory, and text in the file', () => {
    expect(solveWith('mkdir notes', 'cd notes', 'mkdir project')).toEqual([]);
    expect(solveWith('mkdir project', 'touch project/notes.txt')).toEqual(['folder']);
    expect(solveWith("echo 'hi' > project/notes.txt")).toEqual([]);
  });

  it('does not count the whole answer, or no line at all', () => {
    expect(solveWith('mkdir project', 'docker version > project/versions.txt')).toEqual(['folder']);
    expect(
      solveWith('mkdir project', 'docker version | grep nothing > project/versions.txt'),
    ).toEqual(['folder']);
  });
});
