import { LineSession } from '../../testing/line-session';
import type { MachineEvent } from '../../types/events';

/*
 * What the machine view needs from the steps: time that fits, and words for every step that
 * changes what a student sees (08-simulator-spec.md, "Durations").
 */

const LONGEST_COMMAND_MS = 8000;

/** Lines that are typed one after the other, and together change everything there is. */
const LINES_THAT_CHANGE_THE_MACHINE = [
  ['docker run -d --name web nginx', 'docker stop web', 'docker start web', 'docker rm -f web'],
  ['docker run -d --name web nginx', 'docker pause web', 'docker unpause web', 'docker kill web'],
  ['docker run -d --name web nginx', 'docker rename web shop', 'docker restart shop'],
  ['docker run --rm alpine echo hi', 'docker rmi alpine'],
  ['docker run --name old alpine', 'docker container prune -f', 'docker image prune -a -f'],
  ['docker create --name late redis', 'docker start late', 'docker stop -t 0 late'],
  ['docker run -it --name box alpine sh', 'exit'],
  ['docker run -it --rm alpine sh', 'exit'],
  ['docker run -d --name nap alpine sleep 1000', 'docker stop nap'],
];

/** Events that change the picture. The rest is seen in the shell, or nowhere. */
const VISIBLE_EVENTS: ReadonlySet<MachineEvent['type']> = new Set([
  'image.added',
  'image.removed',
  'container.created',
  'container.started',
  'container.exited',
  'container.paused',
  'container.unpaused',
  'container.removed',
  'container.renamed',
  'container.restarting',
] as const);

function sumDurations(steps: readonly { durationMs: number }[]): number {
  return steps.reduce((total, step) => total + step.durationMs, 0);
}

describe('the time of a command', () => {
  it.each(['nginx', 'redis', 'postgres:17-alpine', 'python', 'alpine', 'hello-world'])(
    'pulling and starting %s never takes longer than 8 seconds',
    (image) => {
      const { plan } = new LineSession().run(`docker run -d -e POSTGRES_PASSWORD=x ${image}`);
      expect(sumDurations(plan.steps)).toBeLessThanOrEqual(LONGEST_COMMAND_MS);
    },
  );

  it('spends the same time on unpacking, however many layers there are', () => {
    const { plan } = new LineSession().run('docker pull nginx');
    const unpacking = plan.steps.filter(({ title }) => title.startsWith('Unpack'));

    expect(unpacking).toHaveLength(7);
    expect(sumDurations(unpacking)).toBeLessThanOrEqual(1400);
  });

  it('leaves time to read that the image is missing', () => {
    const { plan } = new LineSession().run('docker run -d nginx');
    const search = plan.steps.find(({ title }) => title === 'Look for the image');

    expect(search?.durationMs).toBeGreaterThan(0);
  });
});

describe('the words of a step', () => {
  it.each(LINES_THAT_CHANGE_THE_MACHINE)('explain every visible change of: %s', (...lines) => {
    const session = new LineSession();
    const steps = lines.flatMap((line) => session.run(line).plan.steps);
    const silent = steps.filter(
      (step) =>
        step.narration === null && step.events.some((event) => VISIBLE_EVENTS.has(event.type)),
    );

    expect(silent.map(({ title }) => title)).toEqual([]);
  });
});
