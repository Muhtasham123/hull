import { findRecordedBlock } from '../../../../tests/real-output';
import { createLine, PlanBuilder } from '../../plan/plan-builder';
import { createMachine } from '../../state/create-machine';
import { TEST_NOW_MS, TEST_SEED } from '../../testing/machine-with';
import type { CommandDefinition, ParsedCommand } from '../../types/command';
import type { CommandPlan } from '../../types/plan';
import { DEPRECATED_HELP_SHORTHAND } from './help';
import { planDockerCommand } from './plan-docker-command';

/*
 * The dispatcher is tested with stand-in commands that use the real paths, usage lines
 * and options, so the texts can be compared with the recordings in
 * docs/real-output/06-help-and-flags.md. The real commands have their own tests.
 */

const HELP_CAPTURE = '06-help-and-flags.md';

interface Call {
  parsed: ParsedCommand;
  commandPath: string;
}

const calls: Call[] = [];

function createStandIn(
  definition: Omit<CommandDefinition, 'summary' | 'plan' | 'options'> &
    Partial<Pick<CommandDefinition, 'options'>>,
): CommandDefinition {
  return {
    summary: '',
    options: [],
    ...definition,
    plan: (parsed, context) => {
      calls.push({ parsed, commandPath: context.commandPath });
      const builder = new PlanBuilder(context.machine);
      builder.addStep({ title: 'Ran', output: [createLine('ran')] });
      return builder.succeed();
    },
  };
}

const STAND_INS: CommandDefinition[] = [
  createStandIn({
    path: ['docker', 'container', 'run'],
    aliases: [['docker', 'run']],
    usage: 'docker container run [OPTIONS] IMAGE [COMMAND] [ARG...]',
    options: [
      { name: 'detach', shortName: 'd', kind: 'flag', description: '' },
      { name: 'name', kind: 'text', description: '' },
      { name: 'publish', shortName: 'p', kind: 'list', description: '' },
    ],
    minArguments: 1,
    maxArguments: null,
    stopsAtFirstArgument: true,
  }),
  createStandIn({
    path: ['docker', 'container', 'ls'],
    aliases: [
      ['docker', 'container', 'list'],
      ['docker', 'container', 'ps'],
      ['docker', 'ps'],
    ],
    usage: 'docker container ls [OPTIONS]',
    options: [
      { name: 'all', shortName: 'a', kind: 'flag', description: '' },
      { name: 'last', shortName: 'n', kind: 'number', description: '' },
    ],
    minArguments: 0,
    maxArguments: 0,
  }),
  createStandIn({
    path: ['docker', 'container', 'rename'],
    aliases: [['docker', 'rename']],
    usage: 'docker container rename CONTAINER NEW_NAME',
    minArguments: 2,
    maxArguments: 2,
  }),
  createStandIn({
    path: ['docker', 'container', 'port'],
    aliases: [['docker', 'port']],
    usage: 'docker container port CONTAINER [PRIVATE_PORT[/PROTO]]',
    minArguments: 1,
    maxArguments: 2,
  }),
  createStandIn({
    path: ['docker', 'container', 'stop'],
    aliases: [['docker', 'stop']],
    usage: 'docker container stop [OPTIONS] CONTAINER [CONTAINER...]',
    options: [{ name: 'timeout', shortName: 't', kind: 'number', description: '' }],
    minArguments: 1,
    maxArguments: null,
  }),
  createStandIn({
    path: ['docker', 'image', 'ls'],
    aliases: [
      ['docker', 'image', 'list'],
      ['docker', 'images'],
    ],
    usage: 'docker image ls [OPTIONS] [REPOSITORY[:TAG]]',
    minArguments: 0,
    maxArguments: 1,
  }),
  createStandIn({
    path: ['docker', 'container', 'cp'],
    aliases: [['docker', 'cp']],
    usage:
      'docker container cp [OPTIONS] CONTAINER:SRC_PATH DEST_PATH|-\n\tdocker cp [OPTIONS] SRC_PATH|- CONTAINER:DEST_PATH',
    minArguments: 2,
    maxArguments: 2,
  }),
  createStandIn({
    path: ['docker', 'system', 'df'],
    usage: 'docker system df [OPTIONS]',
    minArguments: 0,
    maxArguments: 0,
  }),
];

function planWords(line: string): CommandPlan {
  const machine = createMachine(TEST_SEED, TEST_NOW_MS);
  return planDockerCommand(
    line.split(' '),
    { machine, nowMs: TEST_NOW_MS, stdin: null, terminalColumns: 80, isTerminal: true },
    STAND_INS,
  );
}

function readOutput(plan: CommandPlan): string[] {
  return plan.steps.flatMap((step) => step.output.map((line) => line.text));
}

function expectRecorded(command: string): void {
  const recorded = findRecordedBlock(HELP_CAPTURE, command);
  const plan = planWords(command);

  expect(readOutput(plan)).toEqual(recorded.lines);
  expect(plan.exitCode).toBe(recorded.exitCode);
}

beforeEach(() => {
  calls.length = 0;
});

describe('planDockerCommand', () => {
  describe('the root command', () => {
    it.each([
      'docker',
      'docker --help',
      'docker -h',
      'docker --version',
      'docker -v',
      'docker --nope',
      'docker -z',
    ])('%s prints what Docker printed', (command) => {
      expectRecorded(command);
    });

    it('says a real global option is not supported', () => {
      const plan = planWords('docker --debug ps');

      expect(readOutput(plan)[0]).toBe('This simulator does not support `docker --debug` yet.');
      expect(plan.exitCode).toBe(1);
    });
  });

  describe('finding the command', () => {
    it('runs a command with its options and arguments', () => {
      const plan = planWords('docker run -d --name web -p 8080:80 nginx');

      expect(readOutput(plan)).toEqual(['ran']);
      expect(calls).toEqual([
        {
          parsed: {
            arguments: ['nginx'],
            options: { detach: true, name: 'web', publish: ['8080:80'] },
          },
          commandPath: 'docker run',
        },
      ]);
    });

    it.each([
      ['docker container ls', 'docker container ls'],
      ['docker container list', 'docker container ls'],
      ['docker container ps', 'docker container ls'],
      ['docker ps', 'docker ps'],
      ['docker container run alpine', 'docker container run'],
    ])('%s is named %s in messages', (command, commandPath) => {
      planWords(command);

      expect(calls.map((call) => call.commandPath)).toEqual([commandPath]);
    });

    it.each(['docker foo', 'docker init', 'docker container nope', 'docker network nope'])(
      '%s is an unknown command',
      (command) => {
        expectRecorded(command);
      },
    );

    it.each([
      ['docker service ls', 'docker service ls'],
      ['docker compose up', 'docker compose up'],
      ['docker compose nope', 'docker compose'],
      ['docker compose', 'docker compose'],
      ['docker builder prune', 'docker builder prune'],
      ['docker network ls', 'docker network ls'],
    ])('%s says %s is not supported', (command, what) => {
      expect(readOutput(planWords(command))[0]).toBe(
        `This simulator does not support \`${what}\` yet.`,
      );
    });

    it('names the typed path of a command it does not have', () => {
      expect(readOutput(planWords('docker container attach'))[0]).toContain(
        '`docker container attach`',
      );
    });

    it.each([
      ['docker attach web', 'docker attach'],
      ['docker container attach web', 'docker container attach'],
      ['docker plugin install x', 'docker plugin install'],
    ])('%s is real but not supported', (command, what) => {
      const plan = planWords(command);

      expect(readOutput(plan)).toEqual([
        `This simulator does not support \`${what}\` yet.`,
        'hint: the Commands page, in the menu at the top, lists everything that works here.',
      ]);
      expect(plan.exitCode).toBe(1);
    });
  });

  describe('groups', () => {
    it.each([
      'docker container',
      'docker container --help',
      'docker container -h',
      'docker container --nope',
      'docker system',
      'docker image --help',
      'docker compose --help',
    ])('%s prints what Docker printed', (command) => {
      expectRecorded(command);
    });
  });

  describe('help', () => {
    it.each([
      'docker help',
      'docker help run',
      'docker help nope',
      'docker help container ls',
      'docker ps -h',
      'docker container list --help',
    ])('%s prints the recorded help', (command) => {
      expectRecorded(command);
    });

    it('prints the help of a command reached through an alias', () => {
      expect(readOutput(planWords('docker container ls --help'))[0]).toBe(
        'Usage:  docker container ls [OPTIONS]',
      );
    });

    it('prints the root help for docker help', () => {
      expect(readOutput(planWords('docker help'))).toEqual(readOutput(planWords('docker --help')));
    });

    it('prints the help of a group for docker help container', () => {
      expect(readOutput(planWords('docker help container'))).toEqual(
        readOutput(planWords('docker container --help')),
      );
    });

    it('does not run the command when help is asked for', () => {
      planWords('docker run --help');

      expect(calls).toEqual([]);
    });

    it('passes --help to the container after the image name', () => {
      planWords('docker run alpine ls --help');

      expect(calls[0]?.parsed.arguments).toEqual(['alpine', 'ls', '--help']);
    });
  });

  describe('flag and argument errors', () => {
    it.each([
      'docker run --nme x alpine',
      'docker run -z alpine',
      'docker run -zd alpine',
      'docker run --name',
      'docker run -p',
      'docker run -d=nope alpine',
      'docker ps -n abc',
      'docker ps --last',
      'docker ps extra',
      'docker rename a',
      'docker rename',
      'docker stop',
      'docker stop -t abc x',
      'docker port',
      'docker port a b c',
      'docker images a b',
      'docker cp a',
      'docker system df extra',
      'docker container run',
      'docker container ls extra',
      'docker container list extra',
      'docker container ps extra',
      'docker image ls a b',
      'docker image list a b',
      'docker container run --nme x alpine',
    ])('%s prints what Docker printed', (command) => {
      expectRecorded(command);
    });

    it('says a real option of a command is not supported', () => {
      const plan = planWords('docker run --privileged alpine');

      expect(readOutput(plan)[0]).toBe(
        'This simulator does not support `docker run --privileged` yet.',
      );
      expect(calls).toEqual([]);
    });
  });

  describe('streams, as checked in the capture', () => {
    function readFirstLine(command: string, stream: 'stdout' | 'stderr'): string {
      const lines = planWords(command).steps.flatMap((step) => step.output);
      return lines.find((line) => line.stream === stream)?.text ?? '';
    }

    it.each([
      ['docker -h', 'Usage:  docker [OPTIONS] COMMAND', DEPRECATED_HELP_SHORTHAND],
      ['docker ps -h', DEPRECATED_HELP_SHORTHAND, ''],
      ['docker container -h', DEPRECATED_HELP_SHORTHAND, ''],
      ['docker', '', 'Usage:  docker [OPTIONS] COMMAND'],
      ['docker container', '', 'Usage:  docker container COMMAND'],
      ['docker help nope', '', 'unknown help topic: nope'],
      ['docker ps --nope', '', 'unknown flag: --nope'],
      ['docker help', 'Usage:  docker [OPTIONS] COMMAND', ''],
      ['docker help run', 'Usage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]', ''],
      ['docker --version', 'Docker version 29.10.2, build 57d3ebd', ''],
    ])('%s prints "%s" first on stdout and "%s" first on stderr', (command, stdout, stderr) => {
      expect(readFirstLine(command, 'stdout')).toBe(stdout);
      expect(readFirstLine(command, 'stderr')).toBe(stderr);
    });
  });

  it('does not change the machine it was given', () => {
    const machine = createMachine(TEST_SEED, TEST_NOW_MS);
    const before = structuredClone(machine);
    planDockerCommand(
      ['docker', 'run', '-d', 'alpine'],
      { machine, nowMs: TEST_NOW_MS, stdin: null, terminalColumns: 80, isTerminal: true },
      STAND_INS,
    );

    expect(machine).toEqual(before);
  });
});
