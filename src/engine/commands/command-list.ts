import type { CommandDefinition, OptionDefinition } from '../types/command';
import { HOST_COMMANDS } from './host/host-commands';
import { DOCKER_COMMANDS, listTypedPaths } from './registry';

/** One Docker command as the command reference page shows it. */
export interface DockerCommandReference {
  /** The main path, such as "docker container run". */
  command: string;
  /** Other ways to type it, such as "docker run". */
  aliases: string[];
  summary: string;
  usage: string;
  options: OptionReference[];
}

export interface OptionReference {
  /** Such as "-p, --publish". */
  flags: string;
  /** Such as "list", or null for a flag that takes no value. */
  valueLabel: string | null;
  description: string;
}

export interface CommandList {
  docker: DockerCommandReference[];
  /** The commands of the simulated computer's own shell, such as "ls". */
  hostShell: string[];
}

/** Everything the simulator runs, for the command reference page. */
export function listCommands(): CommandList {
  return {
    docker: DOCKER_COMMANDS.map(describeCommand),
    hostShell: [...HOST_COMMANDS.map((command) => command.name), 'docker'].sort(),
  };
}

function describeCommand(definition: CommandDefinition): DockerCommandReference {
  const [command = '', ...aliases] = listTypedPaths(definition);
  return {
    command,
    aliases,
    summary: definition.summary,
    usage: definition.usage,
    options: definition.options.map(describeOption),
  };
}

/** The words Docker's help uses for each kind of value. */
const VALUE_LABELS: Readonly<Record<Exclude<OptionDefinition['kind'], 'flag'>, string>> = {
  text: 'string',
  number: 'int',
  list: 'list',
  'key-value': 'list',
  size: 'bytes',
  decimal: 'decimal',
  filter: 'filter',
};

function describeOption(option: OptionDefinition): OptionReference {
  const longFlag = `--${option.name}`;
  return {
    flags: option.shortName === undefined ? longFlag : `-${option.shortName}, ${longFlag}`,
    valueLabel: option.kind === 'flag' ? null : (option.valueLabel ?? VALUE_LABELS[option.kind]),
    description: option.description,
  };
}
