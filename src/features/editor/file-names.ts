/** The student's home folder, which the shell shows as "~". */
const HOME = '/home/student/';

/** A short name for each path: the name of the file, or its path when two are the same. */
export function nameFiles(paths: readonly string[]): Map<string, string> {
  const names = paths.map(baseNameOf);
  return new Map(
    paths.map((path) => {
      const name = baseNameOf(path);
      const isAlone = names.filter((other) => other === name).length === 1;
      return [path, isAlone ? name : pathFromHome(path)];
    }),
  );
}

/** The path as it is typed in the home folder, such as "app/Dockerfile". */
export function pathFromHome(path: string): string {
  return path.startsWith(HOME) ? path.slice(HOME.length) : path;
}

function baseNameOf(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1);
}
