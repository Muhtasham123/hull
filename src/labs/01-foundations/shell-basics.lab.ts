import { createMachine } from '@/engine';
import type { FileEntry, Machine } from '@/engine';
import type { LabDefinition } from '../lab-types';

const LAB_ID = 'foundations/shell-basics';
const FOLDER = '/home/student/project';

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'A folder for a project',
  createStartingMachine: (nowMs) => createMachine(LAB_ID, nowMs),
  tasks: [
    {
      id: 'folder',
      instruction: 'Make a folder named project in your home directory.',
      hints: [
        'The home directory is where the shell starts. Type cd alone to go back there.',
        'The command that makes a folder is mkdir. The name comes after it.',
        'Type cd and press Enter. Then type mkdir project and press Enter.',
      ],
      isDone: ({ machine }) => machine.hostFiles[FOLDER]?.kind === 'directory',
    },
    {
      id: 'file',
      instruction: 'Put a file named notes.txt into that folder, with a line of text in it.',
      hints: [
        'echo prints text, and > sends what is printed into a file.',
        'Go into the folder first, or put its name before the name of the file: project/notes.txt.',
        "From your home directory, type echo 'my first file' > project/notes.txt and press Enter.",
      ],
      isDone: ({ machine }) => readLines(machine, 'notes.txt').length > 0,
    },
    {
      id: 'filtered',
      instruction:
        'Save only those lines of docker version that contain the word Version, in the file versions.txt in the same folder.',
      hints: [
        'You need a pipe and grep to pick the lines, and > to save them.',
        'First let docker version | grep Version print the right lines. Then add > and the file.',
        'From your home directory, type docker version | grep Version > project/versions.txt and press Enter.',
      ],
      isDone: ({ machine }) => {
        const lines = readLines(machine, 'versions.txt');
        return lines.length > 1 && lines.every((line) => line.includes('Version'));
      },
    },
  ],
  solution: [
    'mkdir project',
    "echo 'my first file' > project/notes.txt",
    'docker version | grep Version > project/versions.txt',
  ],
};

/** The lines with text in a file of the project. None when there is no such file. */
function readLines(machine: Machine, fileName: string): string[] {
  const file: FileEntry | undefined = machine.hostFiles[`${FOLDER}/${fileName}`];
  const content = file?.kind === 'file' ? (file.content ?? '') : '';
  return content.split('\n').filter((line) => line.trim() !== '');
}
