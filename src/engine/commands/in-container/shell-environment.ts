import { findCatalogueImageById } from '../../catalogue/catalogue';
import { HOST_ENVIRONMENT } from '../../state/host-environment';
import type { ShellKind, ToolSet } from '../../types/command';
import type { Container } from '../../types/machine';
import { inBashExportOrder } from '../host/bash-environment';
import { processEnvironment, repositoryOf } from './container-process';

/*
 * The variables a shell in a container hands to its programs. A shell adds some of its
 * own to those Docker gave it, and passes them on in the order of its own table. Copied
 * from docs/real-output/18-container-shells.md.
 */

export interface ContainerShell {
  kind: ShellKind;
  /** True for "sh -c '...'", which names the line in its messages. */
  runsLine: boolean;
  /** True for the script an image starts with, which turns into the container's program. */
  isStartScript?: boolean;
  /** SHLVL, which counts shells inside shells. dash has none of its own. */
  level: number | null;
  /** Set by "NAME=value" without "export". Only the shell sees them. */
  unexported: Readonly<Record<string, string>>;
  /** OLDPWD, once "cd" was used. */
  previousDirectory: string | null;
}

/** The shell a program is started from, or that is asked for a variable. */
export interface ShellPlace {
  container: Container;
  user: string;
  extraEnv: Record<string, string>;
  hasTerminal: boolean;
  directory: string;
  /** Null for a program that Docker starts itself. */
  shell: ContainerShell | null;
}

/** Left-over files, which ubuntu:latest lists in another order than Ubuntu 24.04. */
const GREY = '=00;90';
const NEWER_GREY_FILES =
  '*~ *# *.bak *.old *.orig *.part *.rej *.swp *.tmp *.dpkg-dist *.dpkg-old *.ucf-dist *.ucf-new *.ucf-old *.rpmnew *.rpmorig *.rpmsave';

/** Variables the shell keeps in step itself. The simulator does not let the student set them. */
export const KEPT_BY_SHELL = new Set(['PWD', 'OLDPWD', 'SHLVL', '_']);

/** BusyBox's sh is ash. The sh of Debian and Ubuntu is dash. */
export function shellKindOf(shell: 'sh' | 'bash', tools: ToolSet): ShellKind {
  if (shell === 'bash') {
    return 'bash';
  }
  return tools === 'busybox' ? 'ash' : 'dash';
}

export function environmentOf(place: ShellPlace): Record<string, string> {
  const { container, extraEnv, user, shell } = place;
  const given = processEnvironment(container, place.hasTerminal, extraEnv, user);
  if (shell === null) {
    return given;
  }
  const variables: Record<string, string> = { ...given, PWD: place.directory };
  if (shell.level !== null) {
    variables['SHLVL'] = String(shell.level);
  }
  if (shell.previousDirectory !== null) {
    variables['OLDPWD'] = shell.previousDirectory;
  }
  if (readsUbuntuSettings(place, variables)) {
    variables['LS_COLORS'] ??= colorsOf(container);
  }
  const names = Object.keys(variables);
  const ordered = shell.kind === 'bash' ? inBashExportOrder(names) : inAshExportOrder(names);
  return Object.fromEntries(ordered.map((name) => [name, variables[name] ?? '']));
}

/** Only a typed bash reads /root/.bashrc, and only Ubuntu's sets LS_COLORS there. */
function readsUbuntuSettings(place: ShellPlace, variables: Record<string, string>): boolean {
  const { shell, container } = place;
  const isTypedBash = shell?.kind === 'bash' && !shell.runsLine;
  return isTypedBash && variables['HOME'] === '/root' && repositoryOf(container) === 'ubuntu';
}

/** The host is Ubuntu 24.04 too, so it has the same colors. */
function colorsOf(container: Container): string {
  const colors = HOST_ENVIRONMENT['LS_COLORS'] ?? '';
  if (findCatalogueImageById(container.imageId)?.tag === '24.04') {
    return colors;
  }
  const others = colors.split(':').filter((entry) => entry !== '' && !entry.endsWith(GREY));
  const greyFiles = NEWER_GREY_FILES.split(' ').map((file) => file + GREY);
  // dircolors ends the list with a colon.
  return `${[...others, ...greyFiles].join(':')}:`;
}

const ASH_BUCKET_COUNT = 39;

/** ash and dash keep variables in 39 buckets, and pass them on bucket by bucket. */
function ashBucketOf(name: string): number {
  const bytes = [...new TextEncoder().encode(name)];
  return bytes.reduce((sum, byte) => sum + byte, (bytes[0] ?? 0) << 4) % ASH_BUCKET_COUNT;
}

function inAshExportOrder(names: readonly string[]): string[] {
  return [...names].sort((left, right) => ashBucketOf(left) - ashBucketOf(right));
}

/**
 * False for a variable whose new value would change what the simulator does in a way it
 * does not follow: those the shell keeps itself, and a PATH that loses a folder.
 */
export function canSetVariable(name: string, value: string, currentPath: string): boolean {
  if (name === 'PATH') {
    const folders = value.split(':');
    return currentPath.split(':').every((folder) => folders.includes(folder));
  }
  return !KEPT_BY_SHELL.has(name);
}
