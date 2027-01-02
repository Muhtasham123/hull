import { readRecordedBlocks } from '../../../../tests/real-output';
import { HELP_TEXTS } from '../../data/help-texts.data';
import { findHelpText, readCommandListing, renameUsage } from './help';
import { ROOT_HELP_TEXT } from './root-help-text';

const HELP_CAPTURE = '06-help-and-flags.md';

/** "Aliases:\n  docker container ls, docker ps" lists the other paths of the same command. */
function readAliases(lines: readonly string[]): string[] {
  const index = lines.indexOf('Aliases:');
  const aliasLine = index === -1 ? undefined : lines[index + 1];
  return aliasLine === undefined ? [] : aliasLine.trim().split(', ');
}

/** "Usage:  docker container ls [OPTIONS]" names the command "docker container ls". */
function readUsagePath(usageLine: string): string {
  const words = usageLine.replace('Usage:  ', '').split(' ');
  const firstNonCommandWord = words.findIndex((word) => !/^[a-z]/.test(word));
  return words.slice(0, firstNonCommandWord === -1 ? words.length : firstNonCommandWord).join(' ');
}

describe('findHelpText', () => {
  // "docker builder" prints a help of "docker buildx" with one changed default. The
  // simulator does not have "docker builder" yet, so that text is not kept.
  const helpBlocks = readRecordedBlocks(HELP_CAPTURE).filter(
    (block) => block.command.endsWith(' --help') && block.command !== 'docker builder --help',
  );

  it('has recordings to check', () => {
    expect(helpBlocks.length).toBeGreaterThan(40);
  });

  it.each(helpBlocks.map((block) => [block.command, block] as const))(
    '%s prints the recorded text',
    (_command, block) => {
      const typedPath = block.command.slice(0, -' --help'.length);
      // "docker container list --help" names "docker container ls" on its Usage line.
      const commandPath = readUsagePath(block.lines[0] ?? '');
      const recordedPaths = [typedPath, ...readAliases(block.lines)];

      expect(findHelpText(recordedPaths, commandPath)?.split('\n')).toEqual(block.lines);
    },
  );

  it('returns null for a command with no recorded help', () => {
    expect(findHelpText(['docker nope'], 'docker nope')).toBeNull();
  });
});

describe('renameUsage', () => {
  it('changes only the start of the first line', () => {
    const usage = 'docker cp [OPTIONS] A B\n\tdocker cp [OPTIONS] B A';

    expect(renameUsage(usage, 'docker cp', 'docker container cp')).toBe(
      'docker container cp [OPTIONS] A B\n\tdocker cp [OPTIONS] B A',
    );
  });

  it('renames a usage that is only the path', () => {
    expect(renameUsage('docker container', 'docker container', 'docker x')).toBe('docker x');
  });

  it('refuses a usage that starts with another path, which would be a bug', () => {
    expect(() => renameUsage('docker psx', 'docker ps', 'docker container ls')).toThrow();
  });
});

describe('readCommandListing', () => {
  it('reads the sections of the root help', () => {
    const listing = readCommandListing(ROOT_HELP_TEXT);

    expect(listing).toContainEqual({
      name: 'run',
      summary: 'Create and run a new container from an image',
      section: 'Common Commands',
      isPlugin: false,
    });
    expect(listing).toContainEqual({
      name: 'compose',
      summary: 'Docker Compose',
      section: 'Management Commands',
      isPlugin: true,
    });
    expect(listing).toContainEqual({
      name: 'swarm',
      summary: 'Manage Swarm',
      section: 'Swarm Commands',
      isPlugin: false,
    });
    expect(listing.filter((entry) => entry.section === 'Commands')).toHaveLength(28);
  });

  it('reads the commands of a group', () => {
    const names = readCommandListing(HELP_TEXTS['docker system'] ?? '').map((entry) => entry.name);

    expect(names).toEqual(['df', 'events', 'info', 'prune']);
  });

  it('does not read option lines as commands', () => {
    const listing = readCommandListing(HELP_TEXTS['docker ps'] ?? '');

    expect(listing).toEqual([]);
  });
});
