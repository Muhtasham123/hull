import { PlanBuilder } from '../../plan/plan-builder';
import type { MachineEvent } from '../../types/events';
import type { Container, PackageState, SimulatedPackage } from '../../types/machine';
import { ShellOutput } from '../shell-output';
import type { ProgramContext, ProgramPlan } from './programs';

/*
 * What apt-get and apk share: they need the internet, take a while, and change the files
 * of their own container only.
 */

export interface PackageStep {
  title: string;
  output: ShellOutput;
  durationMs: number;
  /** Fetching something moves packets between the container and the internet. */
  fetches?: string;
  /** What is different once the step is done. */
  packages?: PackageState;
  /** Files it writes, for a package manager whose packages are not in the recordings. */
  events?: readonly MachineEvent[];
}

export function planPackageSteps(
  context: ProgramContext,
  steps: readonly PackageStep[],
  exitCode: number,
): ProgramPlan {
  const builder = new PlanBuilder(context.machine);
  const containerId = context.container.id;
  for (const step of steps) {
    const { packages, fetches } = step;
    builder.addStep({
      title: step.title,
      events: [
        ...(fetches === undefined ? [] : fetchEvents(containerId, fetches)),
        ...(packages === undefined
          ? []
          : [{ type: 'container.packages-changed' as const, containerId, packages }]),
        ...(step.events ?? []),
      ],
      output: step.output.toLines(),
      durationMs: step.durationMs,
    });
  }
  const runsForMs = steps.reduce((total, step) => total + step.durationMs, 0);
  return { kind: 'ran', plan: { ...builder.succeed(), exitCode }, runsForMs };
}

function fetchEvents(containerId: string, label: string) {
  const container = { kind: 'container' as const, containerId };
  const internet = { kind: 'internet' as const };
  const packet = { type: 'trace.packet' as const, isDelivered: true, throughPort: null };
  return [
    { ...packet, from: container, to: internet, label },
    { ...packet, from: internet, to: container, label: 'reply' },
  ];
}

/** Why the package manager cannot run here as recorded, or null. */
export function describePackageProblem(context: ProgramContext): string | null {
  if (context.user !== '' && context.user !== 'root' && context.user !== '0') {
    return 'installing packages as another user than root';
  }
  return describeNetworkProblem(context);
}

export function describeNetworkProblem(context: ProgramContext): string | null {
  return hasInternet(context) ? null : 'installing packages without a network';
}

function hasInternet({ machine, container }: ProgramContext): boolean {
  return container.endpoints.some((endpoint) => {
    const network = machine.networks[endpoint.networkId];
    return network?.driver === 'bridge' && !network.isInternal;
  });
}

export function withInstalled(
  container: Container,
  names: readonly SimulatedPackage[],
  hasLists: boolean,
): PackageState {
  const installed = [...container.packages.installed];
  for (const name of names) {
    if (!installed.includes(name)) {
      installed.push(name);
    }
  }
  return { hasLists, installed };
}

export function outputOf(lines: readonly string[]): ShellOutput {
  const output = new ShellOutput();
  if (lines.length > 0) {
    output.out(`${lines.join('\n')}\n`);
  }
  return output;
}
