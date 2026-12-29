import { findRecordedBlock, readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { DockerSession } from '../../../testing/docker-session';
import { LineSession } from '../../../testing/line-session';
import { RecordedIds } from '../../../testing/recorded-ids';

const TOOLS = '11-container-tools.md';
const CONTAINERS = '08-containers.md';
const FLAGS = '06-help-and-flags.md';

/** The recording's engine had 2 CPUs; the simulated host has 4, as 08-simulator-spec.md says. */
function onTheSimulatedHost(line: string): string {
  return line.replace(
    'range of CPUs is from 0.01 to 2.00, as there are only 2 CPUs available',
    'range of CPUs is from 0.01 to 4.00, as there are only 4 CPUs available',
  );
}

class Recording {
  readonly session = new DockerSession({ nowMs: Date.UTC(2026, 11, 28, 18, 5, 53) });
  readonly ids = new RecordedIds();

  constructor(private readonly file: string) {
    for (const image of ['nginx:alpine', 'alpine', 'hello-world']) {
      this.session.run(`docker pull ${image}`);
    }
  }

  /** Runs a line that printed an ID in the recording, to learn which ID it stands for. */
  start(command: string): void {
    const printed = this.session.run(command).lines.join('\n');
    this.ids.learnFrom(printed, findRecordedBlock(this.file, command).lines.join('\n'));
  }

  /** Learns the ID of a container that printed none, from a recorded line naming it. */
  learnIdOf(name: string, recordedId: string): void {
    const container = Object.values(this.session.machine.containers).find(
      (candidate) => candidate.name === name,
    );
    this.ids.learnFrom(container?.id ?? '', recordedId);
  }

  expectRecorded(block: RecordedBlock): void {
    const result = this.session.run(block.command);
    expect({
      command: block.command,
      lines: result.lines.map((line) => this.ids.apply(line)),
      exitCode: result.exitCode,
    }).toEqual({
      command: block.command,
      lines: block.lines.map(onTheSimulatedHost),
      exitCode: block.exitCode,
    });
  }
}

describe('docker update', () => {
  it('changes limits and restart policies as recorded, with every error', () => {
    const recording = new Recording(TOOLS);
    recording.start('docker run -d --name web -p 8080:80 nginx:alpine');
    recording.start('docker run -d --name al alpine sleep 1000');
    recording.start('docker create --name made alpine');
    recording.session.run('docker run --name hw hello-world');
    recording.learnIdOf('hw', 'b566c6e3c0ed937d0977534da6f16dcd0fa665301e700d5b5ec5d2701d97008c');
    recording.start('docker run -d --name lim -m 64m --cpus 0.5 alpine sleep 1000');

    const blocks = readRecordedBlocks(TOOLS);
    const first = blocks.findIndex((block) => block.command === 'docker update --cpus 2 web');
    const updateBlocks = blocks
      .slice(first, blocks.findIndex((block) => block.command === 'docker update --rm web') + 1)
      .filter((block) => !block.command.startsWith('docker stats'));
    expect(updateBlocks).toHaveLength(25);
    for (const block of updateBlocks) {
      recording.expectRecorded(block);
    }
  });

  it('prints the blocks of file 08', () => {
    const recording = new Recording(CONTAINERS);
    recording.start('docker run -d --name web -p 8080:80 nginx:alpine');

    for (const command of [
      'docker update --cpus 1 web',
      'docker update --memory 64m web',
      'docker update --memory 64m --memory-swap 128m web',
      'docker update --restart always web',
      'docker update web',
      'docker update --cpus 1 nope',
    ]) {
      recording.expectRecorded(findRecordedBlock(CONTAINERS, command));
    }
  });

  it('prints the recorded error without a container', () => {
    const recording = new Recording(FLAGS);

    recording.expectRecorded(findRecordedBlock(FLAGS, 'docker update'));
  });

  it('is also docker container update', () => {
    const recording = new Recording(TOOLS);
    recording.session.run('docker run -d --name al alpine sleep 1000');

    expect(recording.session.run('docker container update --cpus 1.5 al').lines).toEqual(['al']);
    expect(Object.values(recording.session.machine.containers)[0]?.limits.cpus).toBe(1.5);
  });

  it('gives a policy to a process that ends by itself, which then starts again', () => {
    const session = new LineSession();
    session.run('docker pull alpine');
    session.run('docker run -d --name nap alpine sleep 2');
    expect(session.run('docker update --restart always nap').lines).toEqual(['nap']);
    session.wait(4000);

    expect(session.run("docker inspect --format '{{.RestartCount}}' nap").lines).toEqual(['1']);
  });
});
