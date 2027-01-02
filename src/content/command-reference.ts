import type { CommandList, DockerCommandReference } from '@/engine';

/*
 * Arranges the simulator's own list of commands for the command reference page. Nothing is
 * written here by hand about a command, so the page cannot promise more than the shell does.
 */

export interface ReferenceCommand extends DockerCommandReference {
  /** What people type, such as "docker ps". The other names are in "otherNames". */
  name: string;
  otherNames: readonly string[];
  /** The part of the address of the page that leads to this command. */
  anchor: string;
}

export interface CommandGroup {
  id: string;
  title: string;
  commands: readonly ReferenceCommand[];
}

/** The groups Docker itself uses. Commands without a group are about Docker as a whole. */
const GROUPS = [
  { id: 'container', title: 'Containers' },
  { id: 'image', title: 'Images' },
  { id: 'network', title: 'Networks' },
  { id: 'volume', title: 'Volumes' },
  { id: 'system', title: 'Docker itself' },
];
const GROUP_OF_THE_REST = 'system';

export function groupCommands(list: CommandList): CommandGroup[] {
  const commands = list.docker.map(describe);
  return GROUPS.map((group) => ({
    ...group,
    commands: commands
      .filter((command) => findGroupId(command) === group.id)
      .sort((first, second) => first.name.localeCompare(second.name, 'en')),
  })).filter((group) => group.commands.length > 0);
}

/** Every way to type a command of the simulator, such as "docker ps" and "ls". */
export function listTypedNames(list: CommandList): string[] {
  return [
    ...list.docker.flatMap(({ command, aliases }) => [command, ...aliases]),
    ...list.hostShell,
  ];
}

function describe(reference: DockerCommandReference): ReferenceCommand {
  const names = [reference.command, ...reference.aliases];
  const shortest = Math.min(...names.map(countWords));
  const name = names.find((candidate) => countWords(candidate) === shortest) ?? reference.command;
  return {
    ...reference,
    name,
    otherNames: names.filter((candidate) => candidate !== name),
    anchor: name.replaceAll(' ', '-'),
  };
}

/** "docker buildx build" is also "docker image build", so it is about images. */
function findGroupId({ command, aliases }: DockerCommandReference): string {
  const words = [command, ...aliases].map((name) => name.split(' ')[1]);
  return GROUPS.find(({ id }) => words.includes(id))?.id ?? GROUP_OF_THE_REST;
}

function countWords(text: string): number {
  return text.split(' ').length;
}
