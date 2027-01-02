import { listCommands } from '@/engine';
import { groupCommands, listTypedNames } from './command-reference';

const list = listCommands();
const commands = groupCommands(list).flatMap((group) => group.commands);

describe('groupCommands', () => {
  it('has every Docker command of the simulator exactly once', () => {
    expect(commands.map(({ command }) => command).sort()).toEqual(
      list.docker.map(({ command }) => command).sort(),
    );
    expect(new Set(commands.map(({ anchor }) => anchor)).size).toBe(commands.length);
  });

  it('names a command the way people type it', () => {
    const run = commands.find(({ command }) => command === 'docker container run');
    expect(run).toMatchObject({
      name: 'docker run',
      otherNames: ['docker container run'],
      anchor: 'docker-run',
    });
    expect(run?.options).toEqual(
      list.docker.find(({ command }) => command === 'docker container run')?.options,
    );
  });

  it('lists the commands that make and move images with the images and containers', () => {
    const namesIn = (groupId: string) =>
      groupCommands(list)
        .find(({ id }) => id === groupId)
        ?.commands.map(({ name }) => name);
    expect(namesIn('image')).toEqual(
      expect.arrayContaining(['docker build', 'docker load', 'docker save']),
    );
    expect(namesIn('container')).toContain('docker commit');
    expect(namesIn('system')).toContain('docker buildx prune');
  });

  it('puts a command without a group under Docker itself', () => {
    const system = groupCommands(list).find(({ id }) => id === 'system');
    expect(system?.commands.map(({ name }) => name)).toContain('docker version');
  });
});

describe('listTypedNames', () => {
  it('knows the long, the short and the shell commands', () => {
    expect(listTypedNames(list)).toEqual(
      expect.arrayContaining(['docker container run', 'docker run', 'ls']),
    );
  });
});
