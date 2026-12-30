/*
 * The only file that touches localStorage (03-architecture.md, section 7). Every value is
 * wrapped with a version number. Reading never throws: the caller is told what went wrong
 * and goes on without the saved data.
 */

const PREFIX = 'hull:';

/** Anything that can check a shape, such as a zod schema. */
export interface DataSchema<Data> {
  safeParse: (value: unknown) => { success: true; data: Data } | { success: false };
}

/** What is needed to read and write one kind of data. */
export interface SavedFormat<Data> {
  version: number;
  schema: DataSchema<Data>;
}

export type LoadResult<Data> =
  | { kind: 'loaded'; data: Data }
  | { kind: 'missing' }
  /** Something is there, but it is not what this version of the site writes. */
  | { kind: 'damaged' }
  /** The browser does not let this page store anything. */
  | { kind: 'blocked' };

export function loadSaved<Data>(key: string, format: SavedFormat<Data>): LoadResult<Data> {
  let text: string | null;
  try {
    text = localStorage.getItem(PREFIX + key);
  } catch {
    return { kind: 'blocked' };
  }
  if (text === null) {
    return canSave() ? { kind: 'missing' } : { kind: 'blocked' };
  }
  const wrapper = parseJson(text);
  if (!isWrapper(wrapper) || wrapper.version !== format.version) {
    return { kind: 'damaged' };
  }
  const result = format.schema.safeParse(wrapper.data);
  return result.success ? { kind: 'loaded', data: result.data } : { kind: 'damaged' };
}

/** Returns false when the browser refused, for example because the storage is full. */
export function save<Data>(key: string, format: SavedFormat<Data>, data: Data): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ version: format.version, data }));
    return true;
  } catch {
    return false;
  }
}

export function removeSaved(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // Nothing could be saved there either.
  }
}

/** The keys that start with the given text, without the prefix of the site. */
export function listSavedKeys(start: string): string[] {
  try {
    return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? '')
      .filter((key) => key.startsWith(PREFIX + start))
      .map((key) => key.slice(PREFIX.length));
  } catch {
    return [];
  }
}

/** Some browsers let a page read but not write, so only writing shows it. */
function canSave(): boolean {
  const key = `${PREFIX}test`;
  try {
    localStorage.setItem(key, '');
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function isWrapper(value: unknown): value is { version: unknown; data: unknown } {
  return typeof value === 'object' && value !== null && 'version' in value && 'data' in value;
}
