import {
  Activity,
  Box,
  Cpu,
  Database,
  DoorOpen,
  EthernetPort,
  FileText,
  Folder,
  Globe,
  Layers,
  MemoryStick,
  Monitor,
  Network,
  Server,
  ServerCog,
  TextCursorInput,
  Warehouse,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { NodeKind } from '../visualizer-types';

/** One icon for each kind of object, so that color is never the only sign (05-theme.md). */
export const NODE_ICONS: Readonly<Record<NodeKind, LucideIcon>> = {
  client: Monitor,
  daemon: ServerCog,
  image: Layers,
  layer: Layers,
  container: Box,
  network: Network,
  door: DoorOpen,
  port: EthernetPort,
  volume: Database,
  'host-folder': Folder,
  registry: Warehouse,
  internet: Globe,
  process: Activity,
  memory: MemoryStick,
  kernel: Cpu,
  'cluster-node': Server,
  instruction: TextCursorInput,
  stage: FileText,
};
