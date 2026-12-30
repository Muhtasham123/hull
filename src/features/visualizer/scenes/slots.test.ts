// @vitest-environment node
import { machineAfter } from '../testing/play-lines';
import { addNetwork } from '../testing/make-machines';
import { assignSlots, listDrawnNetworks, NO_SLOTS, updateSlots } from './slots';

describe('assignSlots', () => {
  it('gives out places in order', () => {
    expect(assignSlots({}, ['a', 'b', 'c'], 12)).toEqual({ a: 0, b: 1, c: 2 });
  });

  it('keeps the places of the others when one goes', () => {
    expect(assignSlots({ a: 0, b: 1, c: 2 }, ['a', 'c'], 12)).toEqual({ a: 0, c: 2 });
  });

  it('gives a freed place to the next new object', () => {
    expect(assignSlots({ a: 0, c: 2 }, ['a', 'c', 'd', 'e'], 12)).toEqual({
      a: 0,
      c: 2,
      d: 1,
      e: 3,
    });
  });

  it('moves an object without a drawn place into one that becomes free', () => {
    expect(assignSlots({ a: 0, b: 1, c: 2 }, ['b', 'c'], 2)).toEqual({ b: 1, c: 0 });
  });
});

describe('updateSlots', () => {
  it('orders containers by the time they were made', () => {
    const machine = machineAfter(
      'docker run -d --name one nginx',
      'docker run -d --name two nginx',
      'docker run -d --name three nginx',
    );
    const slots = updateSlots(NO_SLOTS, machine).containers;
    const places = Object.values(machine.containers).map(({ name, id }) => [name, slots[id]]);

    expect(Object.fromEntries(places)).toEqual({ one: 0, two: 1, three: 2 });
  });

  it('counts the containers of each image on their own', () => {
    const machine = machineAfter(
      'docker run -d --name one nginx',
      'docker run -d --name two redis',
      'docker run -d --name three nginx',
    );
    const slots = updateSlots(NO_SLOTS, machine).containersOfImage;
    const places = Object.values(machine.containers).map(({ name, id }) => [name, slots[id]]);

    expect(Object.fromEntries(places)).toEqual({ one: 0, two: 0, three: 1 });
  });
});

describe('listDrawnNetworks', () => {
  it('leaves out "host" and "none" until a container uses them', () => {
    const machine = addNetwork(machineAfter(), 'app');
    expect(listDrawnNetworks(machine).map(({ name }) => name)).toEqual(['bridge', 'app']);
  });
});
