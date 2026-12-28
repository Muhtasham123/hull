import { createId, shortenId } from './id';

describe('createId', () => {
  it('makes 64 lowercase hexadecimal characters', () => {
    expect(createId('seed', 3, 'container')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('gives the same ID for the same inputs', () => {
    expect(createId('seed', 3, 'container')).toBe(createId('seed', 3, 'container'));
  });

  it('gives different IDs when any input changes', () => {
    const ids = new Set([
      createId('seed', 3, 'container'),
      createId('other', 3, 'container'),
      createId('seed', 4, 'container'),
      createId('seed', 3, 'network'),
    ]);

    expect(ids.size).toBe(4);
  });
});

describe('shortenId', () => {
  it('keeps the first 12 characters', () => {
    expect(shortenId('f8f6b4d1479654bd3e07c53a811308a52fb85f3a194ce2900ed51050f3cd2994')).toBe(
      'f8f6b4d14796',
    );
  });

  it('drops the sha256 prefix of an image digest', () => {
    expect(
      shortenId('sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8'),
    ).toBe('25a0ee122bb0');
  });
});
