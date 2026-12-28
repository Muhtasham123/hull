import { listCommands } from './command-list';

describe('listCommands', () => {
  it('lists every Docker command with its aliases, usage and options', () => {
    const { docker } = listCommands();
    const run = docker.find((entry) => entry.command === 'docker container run');

    expect(run).toMatchObject({
      aliases: ['docker run'],
      summary: 'Create and run a new container from an image',
      usage: 'docker container run [OPTIONS] IMAGE [COMMAND] [ARG...]',
    });
    expect(run?.options).toContainEqual({
      flags: '-p, --publish',
      valueLabel: 'list',
      description: 'Publish a port',
    });
    expect(run?.options).toContainEqual({
      flags: '-d, --detach',
      valueLabel: null,
      description: 'Run container in background',
    });
  });

  it("lists the host shell's commands", () => {
    expect(listCommands().hostShell).toEqual(expect.arrayContaining(['cd', 'docker', 'ls']));
  });
});
