import { listSavedKeys, loadSaved, removeSaved, save } from './storage';
import type { SavedFormat } from './storage';

/** A schema by hand, because this file must not care where a schema comes from. */
const FORMAT: SavedFormat<number> = {
  version: 1,
  schema: {
    safeParse: (value) =>
      typeof value === 'number' ? { success: true, data: value } : { success: false },
  },
};

/** The part of localStorage that the site uses. */
class FakeStorage {
  protected readonly items = new Map<string, string>();

  get length(): number {
    return this.items.size;
  }

  key(index: number): string | null {
    return [...this.items.keys()][index] ?? null;
  }

  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.items.set(key, value);
  }

  removeItem(key: string): void {
    this.items.delete(key);
  }
}

class FullStorage extends FakeStorage {
  override setItem(): void {
    throw new Error('QuotaExceededError');
  }
}

function useStorage(storage: FakeStorage): FakeStorage {
  vi.stubGlobal('localStorage', storage);
  return storage;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('storage', () => {
  it('gives back what was saved, under a name and a version', () => {
    const storage = useStorage(new FakeStorage());
    expect(save('count', FORMAT, 7)).toBe(true);
    expect(storage.getItem('hull:count')).toBe('{"version":1,"data":7}');
    expect(loadSaved('count', FORMAT)).toEqual({ kind: 'loaded', data: 7 });
    removeSaved('count');
    expect(loadSaved('count', FORMAT)).toEqual({ kind: 'missing' });
  });

  it.each([
    ['no JSON', '{"version":1,'],
    ['no version', '7'],
    ['another version', '{"version":2,"data":7}'],
    ['another shape', '{"version":1,"data":"seven"}'],
    ['nothing', 'null'],
  ])('calls %s damaged and leaves it alone', (_name, text) => {
    const storage = useStorage(new FakeStorage());
    storage.setItem('hull:count', text);
    expect(loadSaved('count', FORMAT)).toEqual({ kind: 'damaged' });
    expect(storage.getItem('hull:count')).toBe(text);
  });

  it('lists only its own keys that start with a text', () => {
    const storage = useStorage(new FakeStorage());
    storage.setItem('other', '');
    save('lab:a', FORMAT, 1);
    save('lab:b', FORMAT, 2);
    save('count', FORMAT, 3);
    expect(listSavedKeys('lab:')).toEqual(['lab:a', 'lab:b']);
  });

  it('says so when the browser lets it read but not write', () => {
    useStorage(new FullStorage());
    expect(loadSaved('count', FORMAT)).toEqual({ kind: 'blocked' });
    expect(save('count', FORMAT, 7)).toBe(false);
  });

  it('never throws when the browser blocks it completely', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadSaved('count', FORMAT)).toEqual({ kind: 'blocked' });
    expect(save('count', FORMAT, 7)).toBe(false);
    expect(listSavedKeys('')).toEqual([]);
    expect(() => {
      removeSaved('count');
    }).not.toThrow();
  });
});
