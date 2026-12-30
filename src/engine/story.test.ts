import { readRecordedBlocks } from '../../tests/real-output';
import type { RecordedBlock } from '../../tests/real-output';
import { withoutHints, wrapAt } from './testing/docker-session';
import { LineSession } from './testing/line-session';
import { RecordedIds } from './testing/recorded-ids';

/*
 * The story that finishes phase 1 of docs/13-build-plan.md: pull nginx, run it with a
 * port, list it, fail on the same name, fail on the same port, read the logs, stop it,
 * remove it and remove the image. Every line is typed into planLine, as the site does,
 * and every printed line must match the recordings.
 *
 * Most of the story is docs/real-output/01-images-containers-volumes-networks.md, in
 * its order. There the container was started again before "docker rm web", so the
 * last two lines come from docs/real-output/07-images.md, which recorded them with
 * web stopped and nothing else using nginx:alpine, as here.
 */

const FIRST = '01-images-containers-volumes-networks.md';
const IMAGES = '07-images.md';
/** File 01 wraps long lines at the width of its terminal. */
const COLUMNS = 160;
/**
 * In file 01 nginx started at 16:32:35 on 27 December 2026, as its logs show. The
 * simulated pull and run take 6 seconds before nginx starts, so the story begins
 * that much earlier.
 */
const RECORDING_MS = Date.UTC(2026, 11, 27, 16, 32, 29, 300);

function recorded(fileName: string, command: string, index = 0): RecordedBlock {
  const block = readRecordedBlocks(fileName).filter((candidate) => candidate.command === command)[
    index
  ];
  if (block === undefined) {
    throw new Error(`No recording ${String(index)} of "${command}" in ${fileName}.`);
  }
  return block;
}

class Story {
  readonly session = new LineSession({ nowMs: RECORDING_MS, terminalColumns: COLUMNS });
  private readonly ids = new RecordedIds();

  /** Types the recorded command and compares what it printed, line by line. */
  type(block: RecordedBlock): void {
    const result = this.session.run(block.command);
    // A line exactly as wide as the terminal went on in the next one, so IDs are learned
    // from the joined text.
    const recordedText = block.lines
      .map((line) => (line.length === COLUMNS ? line : `${line}\n`))
      .join('');
    this.ids.learnFrom(result.lines.join('\n'), recordedText);
    const lines = wrapAt(
      withoutHints(result.lines).map((line) => this.ids.apply(line)),
      COLUMNS,
    );
    expect({ command: block.command, lines, exitCode: result.exitCode }).toEqual({
      command: block.command,
      lines: block.lines,
      exitCode: block.exitCode,
    });
  }

  wait(durationMs: number): void {
    this.session.wait(durationMs);
  }
}

describe('the story of phase 1', () => {
  it('runs nginx from pull to removal, and every line matches the recordings', () => {
    const story = new Story();
    story.type(recorded(FIRST, 'docker pull nginx:alpine'));
    story.type(recorded(FIRST, 'docker run -d --name web -p 8080:80 nginx:alpine'));
    story.type(recorded(FIRST, 'docker ps'));
    story.type(recorded(FIRST, 'docker run -d --name web nginx:alpine'));
    story.type(recorded(FIRST, 'docker run -d --name web2 -p 8080:80 nginx:alpine'));
    // In file 01 web was 2 seconds old and web2 1 second old here.
    story.wait(500);
    story.type(recorded(FIRST, 'docker ps -a'));
    story.type(recorded(FIRST, 'docker rm web2'));
    story.type(recorded(FIRST, 'docker logs --tail 4 web'));
    story.type(recorded(FIRST, 'docker stop web'));
    story.type(recorded(FIRST, 'docker ps -a', 1));
    story.type(recorded(IMAGES, 'docker rm web'));
    story.type(recorded(IMAGES, 'docker rmi nginx:alpine'));

    const { machine } = story.session;
    expect(machine.containers).toEqual({});
    expect(machine.images).toEqual({});
  });
});
