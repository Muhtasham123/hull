import type { Container } from '@/engine';
import type { LabDefinition } from '../lab-types';
import { prepareMachine } from '../prepare-machine';
import { findContainer, wasPageSent } from '../read-machine';

const LAB_ID = 'containers/exec';
const PAGE_PATH = '/usr/share/nginx/html/index.html';
const MINUTE_MS = 60_000;
const EARLIER_LINES = ['docker run -d --name web -p 8080:80 nginx:alpine'];

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Change a page inside a container',
  createStartingMachine: (nowMs) =>
    prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS }),
  tasks: [
    {
      id: 'change-page',
      instruction: `The container web serves the file ${PAGE_PATH}. Put a text of your own into it.`,
      hints: [
        'Open a shell in the container first. The image is built on Alpine, so the shell is sh.',
        'docker exec -it web sh opens it. The prompt changes, because you are inside now.',
        `Inside, type echo 'My page' > ${PAGE_PATH} and press Enter.`,
      ],
      isDone: ({ machine }) => findNewPage(findContainer(machine, 'web')) !== null,
    },
    {
      id: 'see-page',
      instruction: 'Leave the shell, and get the changed page with curl from this computer.',
      hints: [
        'exit leaves the shell. The container goes on running.',
        'The container publishes port 80 on port 8080 of this computer.',
        'Type curl localhost:8080 and press Enter.',
      ],
      isDone: ({ machine }) => {
        const web = findContainer(machine, 'web');
        const changedAtMs = findNewPage(web);
        return changedAtMs !== null && wasPageSent(web, changedAtMs);
      },
    },
    {
      id: 'shell-of-its-own',
      instruction:
        'Make a new container named test from alpine with a shell you can type in. Leave the shell, so that the container stops.',
      hints: [
        'docker exec needs a container that runs already. docker run makes a new one.',
        'Type docker run -it --name test alpine and press Enter.',
        'Then type exit. docker ps -a shows that the container has stopped.',
      ],
      isDone: ({ machine }) => {
        const test = findContainer(machine, 'test');
        return test?.status === 'exited' && test.isInteractive && test.hasTty;
      },
    },
  ],
  solution: [
    'docker exec -it web sh',
    `echo 'My page' > ${PAGE_PATH}`,
    'exit',
    'curl localhost:8080',
    'docker run -it --name test alpine',
    'exit',
  ],
};

/** When the page was changed, or null while it is the one of the image or empty. */
function findNewPage(container: Container | undefined): number | null {
  const page = container?.writableLayer[PAGE_PATH];
  const isChanged = page?.kind === 'file' && (page.content ?? '').trim() !== '';
  return isChanged ? page.modifiedAtMs : null;
}
