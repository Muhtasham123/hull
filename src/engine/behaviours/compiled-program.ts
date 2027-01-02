import { containerFileView, lookUp } from '../files/file-view';
import { childPath, resolvePath } from '../files/paths';
import type { Container } from '../types/machine';

/**
 * What a program that "go build" made prints, wherever it was copied to. Null when the typed
 * name leads to another program, or to none.
 */
export function findCompiledProgram(
  typedName: string,
  container: Container,
  { directory, path }: { directory: string; path: string },
): readonly string[] | null {
  const files = containerFileView(container);
  const places = typedName.includes('/')
    ? [resolvePath(typedName, directory === '' ? '/' : directory, '/')]
    : path.split(':').map((folder) => childPath(folder, typedName));
  for (const place of places) {
    const found = lookUp(files, place);
    if (found.kind === 'found') {
      return found.entry.kind === 'file' ? (found.entry.prints ?? null) : null;
    }
  }
  return null;
}
