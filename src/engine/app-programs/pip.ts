import { outputOf, planPackageSteps } from '../commands/in-container/package-manager';
import { createShellContext } from '../commands/in-container/programs';
import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import type { MachineEvent } from '../types/events';
import {
  flaskInstalledLine,
  flaskInstallLines,
  NEW_VERSION_NOTICE,
  ROOT_WARNING,
} from './pip-messages';
import { directoryOf, hasFolder, joinPath, planFailure, planPrinted, readSource } from './run-app';

/*
 * "pip install" for Flask alone, and for a requirements.txt without packages. The simulator has
 * no registry, so it says honestly that it does not know any other package. Texts from
 * docs/real-output/25-run-in-a-build.md.
 */

const SITE_PACKAGES = '/usr/local/lib/python3.14/site-packages';
const VERSION_LINE = `pip 26.3 from ${SITE_PACKAGES}/pip (python 3.14)`;
const FLASK_VERSIONS = ['3.1.2', '3.1.3'];
const NEWEST_FLASK = '3.1.3';

/** pip compiles itself the first time it runs, which fills this folder. */
const COMPILED_PIP = { path: `${SITE_PACKAGES}/pip/__pycache__`, bytes: 11_190_000 };
const DOWNLOAD_CACHE_BYTES = 1_490_000;
/** From "du -sk" of each folder. */
const FLASK_FOLDERS_KIB: Readonly<Record<string, number>> = {
  blinker: 72,
  'blinker-1.9.0.dist-info': 24,
  click: 1096,
  'click-8.5.1.dist-info': 28,
  flask: 868,
  itsdangerous: 136,
  'itsdangerous-2.2.0.dist-info': 24,
  jinja2: 1392,
  'jinja2-3.1.6.dist-info': 32,
  markupsafe: 116,
  'markupsafe-3.0.4.dist-info': 32,
  werkzeug: 2068,
  'werkzeug-3.1.9.dist-info': 36,
};
const FLASK_INFO_KIB = 32;
const DURATION_MS = { nothing: 1000, flask: 3000 };

interface Wanted {
  /** Null when there is nothing to install. */
  version: string | null;
  /** How pip repeats it: "flask==3.1.2 (from -r requirements.txt (line 1))". */
  text: string;
}

export function planPip(words: readonly string[], context: ProgramContext): ProgramPlan {
  const typed = ['pip', ...words].join(' ');
  const [action, ...rest] = words;
  if (action === '--version' || action === '-V') {
    return planPrinted(context, [{ stream: 'stdout', text: VERSION_LINE }], 0, 'Show the version');
  }
  const names = rest.filter((word) => word !== '--no-cache-dir');
  const usesCache = names.length === rest.length;
  if (action !== 'install' || names.length === 0) {
    return { kind: 'unsupported', what: typed };
  }
  const wanted =
    names[0] === '-r' || names[0] === '--requirement'
      ? readRequirements(names.slice(1), context)
      : readRequirement(names);
  if (wanted === null || hasFolder(context, `${SITE_PACKAGES}/flask`)) {
    return { kind: 'unsupported', what: typed };
  }
  return 'kind' in wanted ? wanted : planInstall(wanted, usesCache, typed, context);
}

/** "flask" or "flask==3.1.2". */
function readRequirement(names: readonly string[]): Wanted | null {
  const [name = ''] = names;
  const [, version = NEWEST_FLASK] = /^flask(?:==(\S+))?$/i.exec(name) ?? [];
  const isKnown = names.length === 1 && /^flask(==|$)/i.test(name);
  return isKnown && FLASK_VERSIONS.includes(version) ? { version, text: name } : null;
}

function readRequirements(
  names: readonly string[],
  context: ProgramContext,
): Wanted | ProgramPlan | null {
  const [file, ...others] = names;
  if (file === undefined || others.length > 0) {
    return null;
  }
  const found = readSource(context, joinPath(directoryOf(context), file));
  if (found.kind === 'missing') {
    const message = `ERROR: Could not open requirements file: [Errno 2] No such file or directory: '${file}'`;
    return planFailure(context, [...NEW_VERSION_NOTICE, message].join('\n'), 1);
  }
  if (found.kind === 'unsupported') {
    return found;
  }
  const lines = found.source.split('\n').map((line) => line.replace(/(^|\s)#.*$/, '').trim());
  const requirements = lines.filter((line) => line !== '');
  if (requirements.length === 0) {
    return { version: null, text: '' };
  }
  const wanted = readRequirement(requirements);
  const lineNumber = lines.findIndex((line) => line !== '') + 1;
  return wanted === null
    ? { kind: 'unsupported', what: `pip with the packages ${requirements.join(', ')}` }
    : { ...wanted, text: `${wanted.text} (from -r ${file} (line ${String(lineNumber)}))` };
}

function planInstall(
  { version, text }: Wanted,
  usesCache: boolean,
  typed: string,
  context: ProgramContext,
): ProgramPlan {
  const { user } = createShellContext(context);
  const warnings = [...(user === 'root' ? [ROOT_WARNING] : []), ...NEW_VERSION_NOTICE];
  const output = outputOf(
    version === null ? [] : [...flaskInstallLines(version, text), '', flaskInstalledLine(version)],
  );
  warnings.forEach((line) => {
    output.error(line);
  });
  return planPackageSteps(
    context,
    [
      {
        title: 'Install the packages',
        output,
        durationMs: DURATION_MS[version === null ? 'nothing' : 'flask'],
        fetches: typed,
        events: writtenFolders(version, usesCache, context),
      },
    ],
    0,
  );
}

function writtenFolders(
  version: string | null,
  usesCache: boolean,
  context: ProgramContext,
): MachineEvent[] {
  const sizes: [string, number][] = [];
  if (!hasFolder(context, COMPILED_PIP.path)) {
    sizes.push([COMPILED_PIP.path, COMPILED_PIP.bytes]);
  }
  const shell = createShellContext(context);
  if (version !== null) {
    const folders = { ...FLASK_FOLDERS_KIB, [`flask-${version}.dist-info`]: FLASK_INFO_KIB };
    for (const [name, kib] of Object.entries(folders)) {
      sizes.push([`${SITE_PACKAGES}/${name}`, kib * 1024]);
    }
    if (usesCache) {
      sizes.push([`${shell.homeDirectory}/.cache`, DOWNLOAD_CACHE_BYTES]);
    }
  }
  return sizes.map(([path, unknownBytes]) => ({
    type: 'container.file-written',
    containerId: context.container.id,
    path,
    entry: {
      kind: 'directory',
      mode: 'drwxr-xr-x',
      owner: shell.user,
      group: shell.user,
      modifiedAtMs: context.nowMs,
      unknownBytes,
    },
  }));
}
