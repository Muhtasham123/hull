import type { Container, Machine } from '@/engine';
import type { LabDefinition } from '../lab-types';
import { prepareMachine } from '../prepare-machine';
import { findContainer, isFrom, wasPageSent } from '../read-machine';

const LAB_ID = 'containers/ports';
const WEB_IMAGE = 'nginx:alpine';
const HTTP_PORT = 80;
const MINUTE_MS = 60_000;
/** The second container failed, because the first has the port. */
const EARLIER_LINES = [
  'docker run -d --name shop -p 8080:80 nginx:alpine',
  'docker run -d --name blog -p 8080:80 nginx:alpine',
];

export const lab: LabDefinition = {
  id: LAB_ID,
  title: 'Two web servers on one computer',
  createStartingMachine: (nowMs) =>
    prepareMachine(LAB_ID, nowMs, { lines: EARLIER_LINES, stepMs: MINUTE_MS }),
  tasks: [
    {
      id: 'reach-shop',
      instruction: 'The container shop runs a web server. Get its page with curl.',
      hints: [
        'curl needs the port of this computer. docker port shop shows it, behind the arrow.',
        'The address is localhost, a colon and that port.',
        'Type curl localhost:8080 and press Enter.',
      ],
      isDone: ({ machine }) => wasPageSent(findContainer(machine, 'shop')),
    },
    {
      id: 'start-blog',
      instruction:
        'The container blog could not start, because shop has its port. Get a container named blog from nginx:alpine running on another port, and leave shop running.',
      hints: [
        'The old container keeps its name and its port setting. Look at it with docker ps -a.',
        'A new port needs a new container. Remove the old one first with docker rm blog.',
        'Type docker run -d --name blog -p 8081:80 nginx:alpine and press Enter.',
      ],
      isDone: ({ machine }) => areBothOpen(machine),
    },
    {
      id: 'reach-blog',
      instruction: 'Get the page of blog with curl too.',
      hints: [
        'Use the number that you wrote before the colon.',
        'With -p 8081:80, type curl localhost:8081 and press Enter.',
      ],
      isDone: ({ machine }) => areBothOpen(machine) && wasPageSent(findContainer(machine, 'blog')),
    },
  ],
  solution: [
    'curl localhost:8080',
    'docker rm blog',
    'docker run -d --name blog -p 8081:80 nginx:alpine',
    'curl localhost:8081',
  ],
};

/** The port nginx waits on can be reached from this computer. */
function isOpen(container: Container | undefined): boolean {
  return (
    container?.status === 'running' &&
    container.ports.some(({ containerPort }) => containerPort === HTTP_PORT)
  );
}

function areBothOpen(machine: Machine): boolean {
  const blog = findContainer(machine, 'blog');
  return (
    isOpen(findContainer(machine, 'shop')) &&
    blog !== undefined &&
    isOpen(blog) &&
    isFrom(machine, blog, WEB_IMAGE)
  );
}
