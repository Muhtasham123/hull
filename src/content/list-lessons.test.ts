import { findNeighbours, listModules } from './list-lessons';

const WRITTEN = ['foundations/first-container', 'images/image-vs-container'];

describe('listModules', () => {
  it('links only the lessons that are written', () => {
    const modules = listModules(WRITTEN);
    expect(modules).toHaveLength(9);
    expect(modules[0]?.number).toBe('01');
    const linked = modules.flatMap(({ lessons }) => lessons).filter(({ href }) => href !== null);
    expect(linked.map(({ href }) => href)).toEqual([
      '/learn/foundations/first-container',
      '/learn/images/image-vs-container',
    ]);
  });
});

describe('findNeighbours', () => {
  it('finds the lessons around one, over the edge of a module', () => {
    const { previous, next } = findNeighbours('foundations/shell-basics', WRITTEN);
    expect(previous).toMatchObject({ id: 'foundations/architecture', href: null });
    expect(next).toMatchObject({ href: '/learn/images/image-vs-container' });
  });

  it('has nothing before the first and after the last', () => {
    expect(findNeighbours('foundations/why-containers', WRITTEN).previous).toBeNull();
    expect(findNeighbours('advanced/final-project', WRITTEN).next).toBeNull();
  });
});
