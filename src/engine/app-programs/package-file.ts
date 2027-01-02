/* The parts of package.json and package-lock.json that the simulator uses. */

export interface PackageFile {
  name: string;
  version: string;
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  /** Everything npm copies to package-lock.json. */
  lockEntry: Record<string, unknown>;
}

/** What npm repeats in package-lock.json, in its order. */
const COPIED_TO_LOCK = ['name', 'version', 'license', 'dependencies', 'devDependencies', 'engines'];

/** Null for a file that npm could not use, or that lacks a name or a version. */
export function readPackageFile(text: string): PackageFile | null {
  const file = readObject(text);
  if (file === null || typeof file['name'] !== 'string' || typeof file['version'] !== 'string') {
    return null;
  }
  const lockEntry = Object.fromEntries(
    COPIED_TO_LOCK.filter((name) => file[name] !== undefined).map((name) => [name, file[name]]),
  );
  return {
    name: file['name'],
    version: file['version'],
    scripts: readTexts(file['scripts']),
    dependencies: readTexts(file['dependencies']),
    devDependencies: readTexts(file['devDependencies']),
    lockEntry,
  };
}

/** The dependencies that a package-lock.json was made for. Null when it cannot be read. */
export function readLockedDependencies(text: string): Record<string, string> | null {
  const packages = readObject(text)?.['packages'];
  const root = isObject(packages) ? packages[''] : undefined;
  return isObject(root)
    ? { ...readTexts(root['dependencies']), ...readTexts(root['devDependencies']) }
    : null;
}

function readObject(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readTexts(value: unknown): Record<string, string> {
  return isObject(value)
    ? Object.fromEntries(
        Object.entries(value).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string',
        ),
      )
    : {};
}
