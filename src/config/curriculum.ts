import type { ModuleId } from './modules';

/*
 * Every planned lesson, in the order of docs/10-curriculum.md. A lesson without a file yet
 * is shown as "Coming soon". A test compares this list with the document.
 */

export interface PlannedLesson {
  /** Module and name, such as "containers/ports". It is also the address of the page. */
  id: string;
  title: string;
  /** False for the few lessons that only compare or explain. */
  hasLab: boolean;
}

export const PLANNED_LESSONS: Readonly<Record<ModuleId, readonly PlannedLesson[]>> = {
  foundations: [
    { id: 'foundations/why-containers', title: 'Why containers exist', hasLab: false },
    { id: 'foundations/first-container', title: 'Your first container', hasLab: true },
    { id: 'foundations/containers-vs-vms', title: 'Containers and virtual machines', hasLab: true },
    { id: 'foundations/architecture', title: 'How Docker is built', hasLab: true },
    { id: 'foundations/shell-basics', title: 'Shell basics you need', hasLab: true },
  ],
  images: [
    { id: 'images/image-vs-container', title: 'Images and containers', hasLab: true },
    { id: 'images/layers', title: 'Layers', hasLab: true },
    { id: 'images/listing', title: 'Listing and reading images', hasLab: true },
    { id: 'images/tags-and-digests', title: 'Names, tags and digests', hasLab: true },
    { id: 'images/cleanup', title: 'Cleaning up images', hasLab: true },
  ],
  containers: [
    { id: 'containers/lifecycle', title: 'The life of a container', hasLab: true },
    { id: 'containers/detached', title: 'Foreground and background', hasLab: true },
    { id: 'containers/logs', title: 'Reading logs', hasLab: true },
    { id: 'containers/ports', title: 'Publishing ports', hasLab: true },
    { id: 'containers/exec', title: 'Going inside', hasLab: true },
    { id: 'containers/environment', title: 'Settings through variables', hasLab: true },
    { id: 'containers/exit-codes', title: 'Exit codes and debugging', hasLab: true },
    { id: 'containers/limits-and-restarts', title: 'Restarting and limits', hasLab: true },
    { id: 'containers/files', title: 'Copying and comparing files', hasLab: true },
  ],
  building: [
    { id: 'building/first-dockerfile', title: 'Your first Dockerfile', hasLab: true },
    { id: 'building/instructions', title: 'Every instruction explained', hasLab: true },
    { id: 'building/cache', title: 'The build cache', hasLab: true },
    { id: 'building/cmd-and-entrypoint', title: 'CMD and ENTRYPOINT', hasLab: true },
    { id: 'building/arg-and-env', title: 'ARG and ENV', hasLab: true },
    { id: 'building/dockerignore', title: 'Keeping files out', hasLab: true },
    { id: 'building/multi-stage', title: 'Multi-stage builds', hasLab: true },
    { id: 'building/best-practices', title: 'Good Dockerfiles', hasLab: true },
  ],
  storage: [
    { id: 'storage/writable-layer', title: 'Why data disappears', hasLab: true },
    { id: 'storage/volumes', title: 'Volumes', hasLab: true },
    { id: 'storage/bind-mounts', title: 'Bind mounts', hasLab: true },
    { id: 'storage/tmpfs-and-read-only', title: 'tmpfs and read-only', hasLab: true },
    { id: 'storage/backup', title: 'Backup and restore', hasLab: true },
  ],
  networking: [
    { id: 'networking/bridge', title: 'How containers connect', hasLab: true },
    { id: 'networking/dns', title: 'Names instead of addresses', hasLab: true },
    { id: 'networking/published-vs-private', title: 'Published and private', hasLab: true },
    { id: 'networking/isolation', title: 'Separating networks', hasLab: true },
    { id: 'networking/host-and-none', title: 'Host and none', hasLab: true },
    { id: 'networking/troubleshooting', title: 'Finding network problems', hasLab: true },
  ],
  registries: [
    { id: 'registries/what-is-a-registry', title: 'What a registry is', hasLab: true },
    { id: 'registries/push', title: 'Pushing your image', hasLab: true },
    { id: 'registries/private-registry', title: 'Running your own registry', hasLab: true },
    { id: 'registries/versioning', title: 'Versions people can trust', hasLab: true },
  ],
  compose: [
    { id: 'compose/by-hand', title: 'Three containers by hand', hasLab: true },
    { id: 'compose/first-file', title: 'Your first Compose file', hasLab: true },
    { id: 'compose/services', title: 'Services, networks, volumes', hasLab: true },
    { id: 'compose/health-and-order', title: 'Start order and health', hasLab: true },
    { id: 'compose/environment', title: 'Settings and .env', hasLab: true },
    { id: 'compose/building', title: 'Building with Compose', hasLab: true },
    { id: 'compose/profiles-and-overrides', title: 'Profiles and extra files', hasLab: true },
    { id: 'compose/scaling', title: 'Scaling', hasLab: true },
  ],
  advanced: [
    { id: 'advanced/namespaces', title: 'Namespaces', hasLab: true },
    { id: 'advanced/cgroups', title: 'Control groups', hasLab: true },
    { id: 'advanced/union-filesystem', title: 'How layers are stacked', hasLab: true },
    { id: 'advanced/runtimes', title: 'containerd and runc', hasLab: true },
    { id: 'advanced/security', title: 'Safer containers', hasLab: true },
    { id: 'advanced/secrets', title: 'Secrets', hasLab: true },
    { id: 'advanced/multi-platform', title: 'Images for several processors', hasLab: true },
    { id: 'advanced/swarm', title: 'Many machines: Swarm', hasLab: true },
    { id: 'advanced/kubernetes', title: 'Where Kubernetes fits', hasLab: false },
    { id: 'advanced/production', title: 'Going to production', hasLab: true },
    { id: 'advanced/final-project', title: 'Final project', hasLab: true },
  ],
};
