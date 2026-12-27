export const MODULE_IDS = [
  'foundations',
  'images',
  'containers',
  'building',
  'storage',
  'networking',
  'registries',
  'compose',
  'advanced',
] as const;

export type ModuleId = (typeof MODULE_IDS)[number];

export interface ModuleInfo {
  id: ModuleId;
  title: string;
  summary: string;
}

/** The order here is the order on the site. */
export const MODULES: readonly ModuleInfo[] = [
  {
    id: 'foundations',
    title: 'Foundations',
    summary: 'What containers are and why people use them.',
  },
  { id: 'images', title: 'Using images', summary: 'Find, read and tidy up ready-made images.' },
  {
    id: 'containers',
    title: 'Running containers',
    summary: 'Start, watch, enter and debug containers.',
  },
  { id: 'building', title: 'Building images', summary: 'Package your own app, small and fast.' },
  { id: 'storage', title: 'Keeping data', summary: 'Make data survive when containers do not.' },
  {
    id: 'networking',
    title: 'Networking',
    summary: 'Let the right containers talk to each other.',
  },
  {
    id: 'registries',
    title: 'Registries',
    summary: 'Share images with other people and machines.',
  },
  { id: 'compose', title: 'Many containers', summary: 'Run a whole app from one file.' },
  { id: 'advanced', title: 'Advanced', summary: 'Internals, security and running for real.' },
];
