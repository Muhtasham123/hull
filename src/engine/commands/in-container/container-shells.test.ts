import { readRecordedBlocks } from '../../../../tests/real-output';
import type { RecordedBlock } from '../../../../tests/real-output';
import { getPrompt } from '../../shell/prompt';
import { LineSession } from '../../testing/line-session';

const SHELLS = '18-container-shells.md';
/** From here on, the recorded lines are not simulated. */
const FIRST_LATER_LINE = 'ls -d /etc';
const PROMPT = /^(?:\S*@box:|box:)?\S* ?[#$] (.+)$/;

const blocks = readRecordedBlocks(SHELLS);
const typedSessions = blocks.filter((block) => block.command.startsWith('docker run --rm -it'));
const lines = blocks.filter((block) => block.command.startsWith('docker exec'));

/** The screen up to the first line that is not simulated. */
function simulatedPart(block: RecordedBlock): string[] {
  const end = block.lines.findIndex((line) => PROMPT.exec(line)?.[1] === FIRST_LATER_LINE);
  return block.lines.slice(0, end);
}

describe('variables and folders in the shell of a container', () => {
  it('has a recorded session for every image with a shell', () => {
    expect(typedSessions).toHaveLength(11);
    expect(lines).toHaveLength(54);
  });

  // dash counts the typed lines in its messages, so those two answers are left out.
  it.each(typedSessions.map((block) => [block.command, block] as const))('%s', (command, block) => {
    const image = command.split(' ').at(-1) ?? '';
    const shell = /--entrypoint (\S+)/.exec(command)?.[1] ?? '';
    const isDash = shell === 'sh' && image === 'ubuntu';
    const session = new LineSession({ terminalColumns: 5000 });
    session.run(`docker pull ${image}`);
    session.run(`docker run --rm -it -e COLOR=red --hostname box ${image} ${shell}`);

    const screen: string[] = [];
    const recorded = simulatedPart(block);
    const unsupported: string[] = [];
    const typed = recorded
      .map((line) => PROMPT.exec(line)?.[1])
      .filter((line) => line !== undefined);
    for (const line of typed) {
      screen.push(getPrompt(session.machine) + line);
      const run = session.run(line);
      if (run.text.includes('does not support')) {
        unsupported.push(line);
      }
      screen.push(...run.lines);
    }
    if (isDash) {
      expect(unsupported).toEqual(['cd /nope', 'export 1a=2', 'export a-b=2']);
      return;
    }
    expect(unsupported).toEqual([]);
    expect(screen).toEqual(recorded);
  });

  it.each(lines.map((block) => [block.command, block] as const))('%s', (command, block) => {
    const session = new LineSession();
    session.run('docker run -d --name box-a --hostname box alpine sleep 1000');
    session.run('docker run -d --name box-u --hostname box ubuntu sleep 1000');
    const run = session.run(command);
    if (command.endsWith('sh -c help')) {
      expect(run.text).toContain('does not support');
      return;
    }
    // The recording kept the two streams apart, and shows stderr after stdout.
    const output = run.plan.steps.flatMap((step) => step.output);
    const inStream = (stream: string) => output.filter((line) => line.stream === stream);
    expect({
      lines: [...inStream('stdout'), ...inStream('stderr')].flatMap((line) =>
        line.text.split('\n'),
      ),
      exitCode: run.exitCode,
    }).toEqual({ lines: block.lines, exitCode: block.exitCode });
  });

  it('says so for variables it cannot follow, and changes nothing', () => {
    const session = new LineSession();
    session.run('docker run -it alpine sh');
    const before = session.run('env').lines;
    for (const line of [
      'export PATH=/nowhere',
      'PATH=/nowhere',
      'export PWD=/tmp',
      'export NAME',
      'export -p',
      'X=5 env',
      'unset HOME',
    ]) {
      expect(session.run(line).text, line).toContain('does not support');
    }
    expect(session.run('env').lines).toEqual(before);
  });

  it('forgets the variables when the shell ends, and keeps them out of other programs', () => {
    const session = new LineSession();
    session.run('docker run -dit --name one ubuntu bash');
    session.run('docker exec -it one bash');
    session.run('export COLOR=red');
    expect(session.run("bash -c 'echo $COLOR $SHLVL'").lines).toEqual(['red 2']);
    session.run('exit');
    expect(session.run('echo "[$COLOR]"').lines).toEqual(['[]']);
    expect(session.run('docker exec one env').text).not.toContain('COLOR');
  });
});

describe('commands that an image has but the simulator does not run', () => {
  it('says so in the image that has them, and "not found" elsewhere', () => {
    const session = new LineSession();
    session.run('docker run -d --name box-a alpine sleep 1000');
    session.run('docker run -d --name box-u ubuntu sleep 1000');
    for (const command of ['docker exec box-a find /', 'docker exec box-u dpkg -l']) {
      expect(session.run(command).text, command).toContain('does not support');
    }
    expect(session.run('docker exec box-a dpkg -l').exitCode).toBe(127);
    expect(session.run("docker exec box-u bash -c 'apk add curl'").exitCode).toBe(127);
  });
});
