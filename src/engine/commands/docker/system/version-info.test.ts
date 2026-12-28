import { findRecordedBlock } from '../../../../../tests/real-output';
import { DockerSession } from '../../../testing/docker-session';

const BUILD = '03-build-and-advanced.md';
const ERRORS = '04-registry-and-errors.md';
const FLAGS = '06-help-and-flags.md';
const RECORDING_MS = Date.UTC(2026, 11, 28, 18, 0, 0);
/** File 04's engine held seven images and ran one container when "docker info" was recorded. */
const SEVEN_IMAGES = [
  'hello-world',
  'alpine',
  'nginx:alpine',
  'redis:alpine',
  'busybox',
  'ubuntu',
  'nginx',
];

function expectRecorded(session: DockerSession, file: string, command: string): void {
  const result = session.run(command);
  const block = findRecordedBlock(file, command);
  expect({ command, lines: result.lines, exitCode: result.exitCode }).toEqual({
    command,
    lines: block.lines,
    exitCode: block.exitCode,
  });
}

describe('docker version', () => {
  it('prints the recorded versions and rejects an argument', () => {
    const session = new DockerSession({ nowMs: RECORDING_MS });
    expectRecorded(session, BUILD, 'docker version');
    expectRecorded(session, FLAGS, 'docker version extra');
    expectRecorded(session, FLAGS, 'docker --version');
  });
});

describe('docker info', () => {
  it("prints the recorded text with the machine's counts and the simulated host", () => {
    const session = new DockerSession({ nowMs: RECORDING_MS });
    for (const name of SEVEN_IMAGES) {
      session.run(`docker pull ${name}`);
    }
    session.run('docker run -d --name web nginx:alpine');
    const result = session.run('docker info');
    // The recorded computer had 15.71GiB and was called "vm"; the simulated host has
    // 8GiB and is called "hull" (08-simulator-spec.md, section 11). Its ID is its own.
    const recorded = findRecordedBlock(ERRORS, 'docker info').lines.map((line) =>
      line
        .replace(' Total Memory: 15.71GiB', ' Total Memory: 8GiB')
        .replace(' Name: vm', ' Name: hull')
        .replace(/^ ID: [0-9a-f-]{36}$/, ' ID: <id>'),
    );
    const shown = result.lines.map((line) => line.replace(/^ ID: [0-9a-f-]{36}$/, ' ID: <id>'));
    expect(shown).toEqual(recorded);
    expect(result.exitCode).toBe(0);
  });

  it('puts the warning on stderr, after the empty line that ends stdout', () => {
    const session = new DockerSession({ nowMs: RECORDING_MS });
    const result = session.run('docker system info');
    const output = result.plan.steps.flatMap((step) => step.output);
    expect(output.at(-2)).toMatchObject({ stream: 'stdout', text: '' });
    expect(output.at(-1)?.stream).toBe('stderr');
    expect(output.find((line) => line.text.startsWith(' ID: '))?.text).toMatch(
      /^ ID: [0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});
