import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import type { CommandContext, CommandDefinition } from '../../../types/command';
import type { CommandPlan } from '../../../types/plan';

/*
 * "docker version": the versions of the client and of each part of the engine, copied
 * from docs/real-output/03-build-and-advanced.md. They are the versions the simulator
 * copies its output from, so they never change.
 */

const VERSION_LINES = [
  'Client: Docker Engine - Community',
  ' Version:           29.10.2',
  ' API version:       1.57',
  ' Go version:        go1.27.5',
  ' Git commit:        57d3ebd',
  ' Built:             Thu Dec 10 20:26:16 2026',
  ' OS/Arch:           linux/amd64',
  ' Context:           default',
  '',
  'Server: Docker Engine - Community',
  ' Engine:',
  '  Version:          29.10.2',
  '  API version:      1.57 (minimum version 1.40)',
  '  Go version:       go1.27.5',
  '  Git commit:       d47b472',
  '  Built:            Thu Dec 10 20:26:36 2026',
  '  OS/Arch:          linux/amd64',
  '  Experimental:     false',
  ' containerd:',
  '  Version:          v2.4.3',
  '  GitCommit:        4c315d1b6e22360ebab31214e9e4302f503988df',
  ' runc:',
  '  Version:          1.5.3',
  '  GitCommit:        v1.5.3-0-g46365c62',
  ' docker-init:',
  '  Version:          0.19.0',
  '  GitCommit:        de40ad0',
];

export const versionCommand: CommandDefinition = {
  path: ['docker', 'version'],
  summary: 'Show the Docker version information',
  usage: 'docker version [OPTIONS]',
  options: [],
  minArguments: 0,
  maxArguments: 0,
  plan: planVersion,
};

function planVersion(_parsed: unknown, context: CommandContext): CommandPlan {
  const builder = new PlanBuilder(context.machine);
  builder.addStep({
    title: 'Ask for the versions',
    narration:
      'The client prints its own version, then asks the engine for the versions of the daemon, containerd and runc.',
    events: [{ type: 'trace.api-request', method: 'GET', path: '/version' }],
    output: VERSION_LINES.map((line) => createLine(line)),
  });
  return builder.succeed();
}
