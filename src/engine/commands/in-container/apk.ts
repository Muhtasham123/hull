import { apkImageOf, hasInstalled } from '../../catalogue/packages/packages';
import {
  describePackageProblem,
  outputOf,
  planPackageSteps,
  withInstalled,
} from './package-manager';
import type { ProgramContext, ProgramPlan } from './programs';

/*
 * Alpine's package manager: "apk update" and "apk add curl". In a terminal apk also draws
 * a progress bar, which is gone when it ends. Texts from docs/real-output/16-packages.md.
 */

const UPDATE_MS = 2000;
const INSTALL_MS = 3000;

export function planApk(words: readonly string[], context: ProgramContext): ProgramPlan {
  const image = apkImageOf(context.container);
  if (image === null) {
    return { kind: 'unsupported', what: ['apk', ...words].join(' ') };
  }
  const request = readApkWords(words);
  if (typeof request === 'string') {
    return { kind: 'unsupported', what: request };
  }
  const problem = describePackageProblem(context);
  if (problem !== null) {
    return { kind: 'unsupported', what: problem };
  }
  const { packages } = context.container;
  if (request.action === 'update') {
    const step = {
      title: 'Fetch the package lists',
      output: outputOf(image.updateLines),
      durationMs: UPDATE_MS,
      fetches: 'apk update',
      packages: { ...packages, hasLists: true },
    };
    return planPackageSteps(context, [step], 0);
  }
  const isThere = hasInstalled(context.container, 'curl');
  const step = {
    title: 'Install curl',
    output: outputOf([...(isThere ? [] : image.installLines), image.summary]),
    durationMs: INSTALL_MS,
    fetches: 'apk add curl',
    packages: withInstalled(
      context.container,
      ['curl'],
      packages.hasLists || !request.isWithoutCache,
    ),
  };
  return planPackageSteps(context, [step], 0);
}

/** What was asked, or what is not simulated. */
function readApkWords(
  words: readonly string[],
): { action: 'update' } | { action: 'add'; isWithoutCache: boolean } | string {
  const typed = ['apk', ...words].join(' ');
  const flags = words.filter((word) => word.startsWith('-'));
  const [action, ...names] = words.filter((word) => !word.startsWith('-'));
  if (action === 'update' && names.length === 0 && flags.length === 0) {
    return { action };
  }
  if (action !== 'add' || names.length === 0 || flags.some((flag) => flag !== '--no-cache')) {
    return typed;
  }
  if (names.some((name) => name !== 'curl')) {
    return `${typed} (curl is the only package simulated for apk)`;
  }
  return { action, isWithoutCache: flags.length > 0 };
}
