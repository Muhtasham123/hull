import { DEBCONF_MARK } from '../../catalogue/packages/package-image';
import type { AptImage, AptInstall, AptInstallName } from '../../catalogue/packages/package-image';
import { aptImageOf, hasInstalled, packagesIn } from '../../catalogue/packages/packages';
import type { Container, SimulatedPackage } from '../../types/machine';
import { ShellOutput } from '../shell-output';
import { containerLacks } from '../../behaviours/program-presence';
import { debconfLines, preconfigureLines } from './debconf';
import {
  describePackageProblem,
  outputOf,
  planPackageSteps,
  withInstalled,
} from './package-manager';
import type { PackageStep } from './package-manager';
import type { ProgramContext, ProgramPlan } from './programs';

/*
 * The package manager of Debian and Ubuntu: "apt-get update" and "apt-get install" of curl
 * and iputils-ping. Each image installs its own versions. The lines are put together from
 * the package lists in src/engine/catalogue/packages, the way apt and dpkg print them in
 * docs/real-output/16-packages.md. In a terminal both also draw progress, which is gone
 * when they end.
 */

const READ_MS = 500;
const UPDATE_MS = 2000;
const DOWNLOAD_MS = 1500;
const UNPACK_MS = 1000;
const SET_UP_MS = 1000;
const NOT_FOUND_EXIT_CODE = 100;
/** dpkg numbers the archives when there are more than this. */
const MOST_ARCHIVES_WITHOUT_NUMBER = 5;
/** apt starts a new line when a name would end within this many columns of the edge. */
const COLUMNS_KEPT_FREE = 2;
const COLUMNS_WITHOUT_TERMINAL = 80;

const PACKAGES: readonly SimulatedPackage[] = ['curl', 'iputils-ping'];

type AptRequest =
  { action: 'update' } | { action: 'install'; names: SimulatedPackage[]; saysYes: boolean };

export function planAptGet(words: readonly string[], context: ProgramContext): ProgramPlan {
  const image = aptImageOf(context.container);
  const request = readAptWords(words);
  if (image === null) {
    return { kind: 'unsupported', what: ['apt-get', ...words].join(' ') };
  }
  if (typeof request === 'string') {
    return { kind: 'unsupported', what: request };
  }
  const problem = describePackageProblem(context);
  if (problem !== null) {
    return { kind: 'unsupported', what: problem };
  }
  return request.action === 'update'
    ? planUpdate(image, context)
    : planInstall(image, request, context);
}

/** What was asked, or what is not simulated. */
function readAptWords(words: readonly string[]): AptRequest | string {
  const typed = ['apt-get', ...words].join(' ');
  const flags = words.filter((word) => word.startsWith('-'));
  const [action, ...names] = words.filter((word) => !word.startsWith('-'));
  if (action === 'update' && names.length === 0 && flags.length === 0) {
    return { action };
  }
  const hasOtherFlag = flags.some((flag) => flag !== '-y' && flag !== '--yes');
  if (action !== 'install' || names.length === 0 || hasOtherFlag) {
    return typed;
  }
  const known = PACKAGES.filter((name) => names.includes(name));
  if (known.length !== names.length) {
    return `${typed} (curl and iputils-ping are the only packages simulated for apt-get)`;
  }
  return { action, names: known, saysYes: flags.length > 0 };
}

function planUpdate(image: AptImage, context: ProgramContext): ProgramPlan {
  const { packages } = context.container;
  const lines = packages.hasLists ? image.repeatedUpdateLines : image.updateLines;
  const step: PackageStep = {
    title: 'Fetch the package lists',
    output: outputOf([...lines, progressLine('Reading package lists', context)]),
    durationMs: UPDATE_MS,
    fetches: 'apt-get update',
    packages: { ...packages, hasLists: true },
  };
  return planPackageSteps(context, [step], 0);
}

function planInstall(
  image: AptImage,
  request: Extract<AptRequest, { action: 'install' }>,
  context: ProgramContext,
): ProgramPlan {
  const { container } = context;
  const present = request.names.filter((name) => isPresent(container, name));
  const wanted = request.names.filter((name) => !present.includes(name));
  const head = ['Reading package lists', 'Building dependency tree', 'Reading state information'];
  const output = outputOf(head.map((text) => progressLine(text, context)));
  const readStep: PackageStep = { title: 'Read the package lists', output, durationMs: READ_MS };
  if (wanted.length > 0 && !packagesIn(container).hasLists) {
    for (const name of wanted) {
      output.error(`E: Unable to locate package ${name}`);
    }
    return planPackageSteps(context, [readStep], NOT_FOUND_EXIT_CODE);
  }
  for (const name of present) {
    output.out(`${name} is already the newest version (${image.versions[name]}).\n`);
  }
  if (image.saysSolving) {
    output.out(`${progressLine('Solving dependencies', context)}\n`);
  }
  if (wanted.length === 0) {
    output.out(`${countLine(0, image)}\n`);
    return planPackageSteps(context, [readStep], 0);
  }
  const install = image.installs[installName(container, wanted)];
  if (install === undefined) {
    return { kind: 'unsupported', what: `apt-get install ${wanted.join(' ')} here` };
  }
  printSummary(output, image, install, request.names, context);
  if (!request.saysYes) {
    return planUnanswered(readStep, wanted, context);
  }
  const packages = withInstalled(container, wanted, true);
  return planPackageSteps(
    context,
    [
      readStep,
      {
        title: 'Download the packages',
        output: downloadOutput(image, install, context),
        durationMs: DOWNLOAD_MS,
        fetches: `apt-get install ${wanted.join(' ')}`,
      },
      { title: 'Unpack', output: unpackOutput(image, install), durationMs: UNPACK_MS },
      {
        title: 'Set up',
        output: setUpOutput(image, install, context),
        durationMs: SET_UP_MS,
        packages,
      },
    ],
    0,
  );
}

/** Without "-y" apt-get asks first. With nobody at the keyboard it gives up. */
function planUnanswered(
  readStep: PackageStep,
  wanted: readonly SimulatedPackage[],
  context: ProgramContext,
): ProgramPlan {
  if (context.isTerminal || context.stdin !== '') {
    return { kind: 'unsupported', what: `apt-get install ${wanted.join(' ')} without -y` };
  }
  readStep.output.out('Do you want to continue? [Y/n] Abort.\n');
  return planPackageSteps(context, [readStep], 1);
}

function isPresent(container: Container, name: SimulatedPackage): boolean {
  const program = name === 'iputils-ping' ? 'ping' : name;
  return containerLacks(container, program) === false;
}

function installName(container: Container, wanted: readonly SimulatedPackage[]): AptInstallName {
  const [name = 'curl', second] = wanted;
  if (second !== undefined) {
    return 'both';
  }
  if (name === 'curl') {
    return hasInstalled(container, 'iputils-ping') ? 'curl after iputils-ping' : name;
  }
  return hasInstalled(container, 'curl') ? 'iputils-ping after curl' : name;
}

/** "Reading package lists...", which a terminal shows with "Done" behind it. */
function progressLine(text: string, context: ProgramContext): string {
  return context.isTerminal ? `${text}... Done` : `${text}...`;
}

function countLine(count: number, image: AptImage): string {
  return `0 upgraded, ${String(count)} newly installed, 0 to remove and ${String(image.notUpgraded)} not upgraded.`;
}

function printSummary(
  output: ShellOutput,
  image: AptImage,
  install: AptInstall,
  asked: readonly string[],
  context: ProgramContext,
): void {
  const columns = context.isTerminal ? context.terminalColumns : COLUMNS_WITHOUT_TERMINAL;
  const names = readNames(install.packages).sort();
  const additional = names.filter((name) => !asked.includes(name));
  const lists: [string, string[]][] = [
    [
      'The following additional packages will be installed:',
      // apt compares only how many packages it installs with how many were asked for.
      names.length === asked.length ? [] : additional,
    ],
    ['Suggested packages:', readChoices(install.suggested)],
    ['Recommended packages:', readChoices(install.recommended)],
    ['The following NEW packages will be installed:', names],
  ];
  for (const [title, entries] of lists) {
    if (entries.length > 0) {
      output.out(`${[title, ...wrapNames(entries, columns)].join('\n')}\n`);
    }
  }
  const lines = [
    countLine(names.length, image),
    `Need to get ${install.downloadSize} of archives.`,
    `After this operation, ${install.diskSpace} of additional disk space will be used.`,
  ];
  output.out(`${lines.join('\n')}\n`);
}

function readNames(text: string): string[] {
  return text === '' ? [] : text.split(' ');
}

/** "a | b" offers a choice. A line can break before the bar but not after it. */
function readChoices(text: string): string[] {
  return text === '' ? [] : text.split(/(?<!\|) /);
}

/** Two spaces, then as many names as fit. */
function wrapNames(names: readonly string[], columns: number): string[] {
  const lines: string[] = [];
  let line = ' ';
  for (const name of names) {
    if (line !== ' ' && line.length + 1 + name.length > columns - COLUMNS_KEPT_FREE) {
      lines.push(line);
      line = ' ';
    }
    line += ` ${name}`;
  }
  return [...lines, line];
}

/** Without a terminal apt keeps "Fetched" back until debconf is done. */
function downloadOutput(
  image: AptImage,
  install: AptInstall,
  context: ProgramContext,
): ShellOutput {
  const names = readNames(install.packages);
  const output = outputOf(
    names.map((name, index) => `Get:${String(index + 1)} ${image.archives[name] ?? ''}`),
  );
  const fetched = `Fetched ${install.fetched}\n`;
  const { errors, lines } = preconfigureLines(image, names, context.isTerminal);
  if (context.isTerminal) {
    output.out(fetched);
  }
  errors.forEach((line) => {
    output.error(line);
  });
  lines.forEach((line) => {
    output.out(`${line}\n`);
  });
  if (!context.isTerminal) {
    output.out(fetched);
  }
  return output;
}

interface Archive {
  processor: string;
  version: string;
  /** "libpsl5t64:amd64", the name dpkg uses. */
  fullName: string;
}

/** Reads "http://… noble/main amd64 openssl amd64 3.0.13 [1002 kB]". */
function readArchive(image: AptImage, name: string): Archive {
  const [, , , , processor = '', version = ''] = (image.archives[name] ?? '').split(' ');
  const isNamedWithProcessor = readNames(image.namedWithProcessor).includes(name);
  return { processor, version, fullName: isNamedWithProcessor ? `${name}:${processor}` : name };
}

function unpackOutput(image: AptImage, install: AptInstall): ShellOutput {
  const names = readNames(install.packages);
  const isNumbered = names.length > MOST_ARCHIVES_WITHOUT_NUMBER;
  const lines = names.flatMap((name, index) => {
    const { processor, version, fullName } = readArchive(image, name);
    const number = isNumbered ? `${String(index).padStart(2, '0')}-` : '';
    const file = `${number}${name}_${version.replace(':', '%3a')}_${processor}.deb`;
    return [
      `Selecting previously unselected package ${fullName}.`,
      ...(index === 0
        ? [
            `(Reading database ... ${String(install.knownFiles)} files and directories currently installed.)`,
          ]
        : []),
      `Preparing to unpack .../${file} ...`,
      `Unpacking ${fullName} (${version}) ...`,
    ];
  });
  return outputOf(lines);
}

function setUpOutput(image: AptImage, install: AptInstall, context: ProgramContext): ShellOutput {
  const output = new ShellOutput();
  for (const name of readNames(install.setUp)) {
    const { version, fullName } = readArchive(image, name);
    output.out(`Setting up ${fullName} (${version}) ...\n`);
    printNotes(output, image, image.setUpNotes[name] ?? [], context);
  }
  for (const name of readNames(install.triggers)) {
    printNotes(output, image, image.triggers[name] ?? [], context);
  }
  return output;
}

function printNotes(
  output: ShellOutput,
  image: AptImage,
  notes: readonly string[],
  context: ProgramContext,
): void {
  // dpkg sends what the install scripts print, errors too, to its own output.
  for (const note of notes) {
    const lines =
      note === DEBCONF_MARK ? debconfLines(image.debconf, context.isTerminal, null) : [note];
    output.out(`${lines.join('\n')}\n`);
  }
}
