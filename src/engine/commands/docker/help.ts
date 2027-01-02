import { createLine, PlanBuilder } from '../../plan/plan-builder';
import type { Machine } from '../../types/machine';
import type { CommandPlan } from '../../types/plan';
import { needEngineData } from '../../data/engine-data';
import { ROOT_HELP_TEXT } from './root-help-text';

/*
 * Reads the recorded help texts: what "--help" prints, which commands a group has, and
 * which flags a command takes. The texts themselves are in
 * src/engine/data/help-texts.data.ts, which is loaded when a command needs one.
 */

const USAGE_PREFIX = 'Usage:  ';

/** Printed before the help when the student types -h instead of --help. */
export const DEPRECATED_HELP_SHORTHAND = 'Flag shorthand -h has been deprecated, use --help';

/**
 * Finds the help of a command under any of the paths it was recorded as, and names
 * commandPath on its Usage line, the way Docker does for aliases.
 */
export function findHelpText(recordedPaths: readonly string[], commandPath: string): string | null {
  for (const recordedPath of recordedPaths) {
    const builderHelp = findBuilderHelp(recordedPath);
    if (builderHelp !== null) {
      return builderHelp;
    }
    const text =
      recordedPath === 'docker' ? ROOT_HELP_TEXT : needEngineData('help-texts')[recordedPath];
    if (text !== undefined && text.startsWith(USAGE_PREFIX)) {
      const usage = text.slice(USAGE_PREFIX.length);
      return USAGE_PREFIX + renameUsage(usage, recordedPath, commandPath);
    }
  }
  return null;
}

/** What these print is the help of "docker buildx", where one more default is named. */
const BUILDX_PATHS: Readonly<Record<string, string>> = {
  'docker build': 'docker buildx build',
  'docker image build': 'docker buildx build',
  'docker builder': 'docker buildx',
  'docker builder build': 'docker buildx build',
  'docker builder prune': 'docker buildx prune',
};
const BUILDER_OPTION = 'Override the configured builder instance';

function findBuilderHelp(path: string): string | null {
  const buildxPath = BUILDX_PATHS[path];
  const text = buildxPath === undefined ? undefined : needEngineData('help-texts')[buildxPath];
  return text?.replace(BUILDER_OPTION, `${BUILDER_OPTION} (default "default")`) ?? null;
}

/**
 * Puts another command path at the start of a usage text:
 * "docker container ls [OPTIONS]" becomes "docker ps [OPTIONS]".
 * Only the start changes; a second usage line keeps its own words, as in Docker.
 */
export function renameUsage(usage: string, fromPath: string, toPath: string): string {
  const hasPath = usage.startsWith(fromPath);
  const startsWithPath =
    usage === fromPath || (hasPath && /^[ \n]/.test(usage.slice(fromPath.length)));
  if (!startsWithPath) {
    throw new Error(`The usage "${usage}" does not start with "${fromPath}".`);
  }
  return toPath + usage.slice(fromPath.length);
}

export interface CommandListing {
  name: string;
  summary: string;
  /** The heading it is listed under, such as "Management Commands". */
  section: string;
  /** Plugins such as "compose" are marked with a star and handle their own errors. */
  isPlugin: boolean;
}

/** "Commands:", "Common Commands:", "Management Commands:" and "Swarm Commands:". */
const SECTION_HEADING = /^((?:[A-Z][a-z]+ )?Commands):$/;
/** "  buildx*     Docker Buildx": the star marks a plugin. */
const COMMAND_LINE = /^ {2}([a-z][a-z0-9-]*)(\*?) +(\S.*)$/;

/** The commands a help text lists, such as "ls" and "prune" in "docker image --help". */
export function readCommandListing(helpText: string): CommandListing[] {
  const listing: CommandListing[] = [];
  let section: string | null = null;
  for (const line of helpText.split('\n')) {
    const heading = SECTION_HEADING.exec(line);
    if (heading !== null) {
      section = heading[1] ?? null;
      continue;
    }
    // A section ends at the first line that is not indented, such as the blank line.
    if (!line.startsWith('  ')) {
      section = null;
      continue;
    }
    const entry = COMMAND_LINE.exec(line);
    if (section !== null && entry !== null) {
      const [, name = '', star, summary = ''] = entry;
      listing.push({ name, summary, section, isPlugin: star === '*' });
    }
  }
  return listing;
}

export interface HelpRequest {
  /**
   * "--help" prints to stdout, but "docker" or "docker container" on their own print
   * the same text to stderr, because they were not given a command.
   */
  stream: 'stdout' | 'stderr';
  /**
   * Where the note about -h goes, or null when --help was typed. Docker prints it on
   * stderr for "docker -h" but on stdout for "docker ps -h".
   */
  deprecationNoteStream: 'stdout' | 'stderr' | null;
}

/** Prints a help text. Exit code 0. */
export function planHelp(machine: Machine, helpText: string, request: HelpRequest): CommandPlan {
  const output = helpText.split('\n').map((text) => createLine(text, 'normal', request.stream));
  if (request.deprecationNoteStream !== null) {
    output.unshift(createLine(DEPRECATED_HELP_SHORTHAND, 'normal', request.deprecationNoteStream));
  }
  const builder = new PlanBuilder(machine);
  builder.addStep({ title: 'Show help', output });
  return builder.succeed();
}
