import type { AptImage, DebconfLines } from '../../catalogue/packages/package-image';

/*
 * debconf asks a package's questions. It tries one way of asking after the other and says
 * why each fails, which fills the screen but is harmless. From docs/real-output/16-packages.md.
 */

const DIALOG = '/usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79';
const NO_TERMINAL = '(This frontend requires a controlling tty.)';
/** The end of a message Perl wrote, where it adds what it was reading. */
const PERL_LINE = /( line \d+)\.\)$/;
/** debconf shows its progress when it looks through more packages than this. */
const MOST_PACKAGES_WITHOUT_PROGRESS = 30;
/** The package here that has questions to prepare. */
const PACKAGE_WITH_QUESTIONS = 'ca-certificates';

/**
 * What debconf says about each way of asking. "listedPackages" is how many names it was
 * given on its input, which Perl adds to the message; null when it was given none.
 */
export function debconfLines(
  { readlineProblem, readlineProblemInTerminal, teletypeNeedsTerminal }: DebconfLines,
  isTerminal: boolean,
  listedPackages: number | null,
): string[] {
  const input = listedPackages === null ? '' : `, <STDIN> line ${String(listedPackages)}`;
  const dialogProblem = isTerminal
    ? `(No usable dialog-like program is installed, so the dialog based frontend cannot be used. at ${DIALOG}${input}.)`
    : '(TERM is not set, so the dialog frontend is not usable.)';
  const lines = [...failure('Dialog', dialogProblem), 'falling back to frontend: Readline'];
  const problem = isTerminal ? readlineProblemInTerminal : readlineProblem;
  if (problem !== null) {
    lines.push(
      ...failure('Readline', problem.replace(PERL_LINE, `$1${input}.)`)),
      'falling back to frontend: Teletype',
    );
  }
  if (!isTerminal && teletypeNeedsTerminal) {
    lines.push(...failure('Teletype', NO_TERMINAL), 'falling back to frontend: Noninteractive');
  }
  return lines.map((line) => `debconf: ${line}`);
}

function failure(way: string, problem: string): string[] {
  return [`unable to initialize frontend: ${way}`, problem];
}

/** What debconf prints between fetching the packages and unpacking them. */
export function preconfigureLines(
  image: AptImage,
  names: readonly string[],
  isTerminal: boolean,
): { errors: string[]; lines: string[] } {
  if (!image.debconf.runsBeforeUnpacking) {
    return {
      errors: ['debconf: delaying package configuration, since apt-utils is not installed'],
      lines: [],
    };
  }
  const lines: string[] = [];
  if (isTerminal && names.length > MOST_PACKAGES_WITHOUT_PROGRESS) {
    lines.push('Extracting templates from packages: 100%');
  }
  if (names.includes(PACKAGE_WITH_QUESTIONS)) {
    lines.push('Preconfiguring packages ...');
  }
  return { errors: debconfLines(image.debconf, isTerminal, names.length), lines };
}
