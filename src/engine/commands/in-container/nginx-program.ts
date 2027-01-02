import { findImageOf } from '../../state/selectors';
import { checkNginxConfig, formatNginxTime } from '../../behaviours/main-process';
import { planShellResult, ShellOutput } from '../shell-output';
import type { ProgramContext, ProgramPlan } from './programs';

/*
 * "nginx -t", which reads the settings and says whether nginx could start with them. Recorded
 * in docs/real-output/22-memory-settings-and-paths.md.
 */

const CONFIG_FILE = '/etc/nginx/nginx.conf';
/** A container without USER runs as root, and its user is then empty. */
const ROOT_NAMES = ['', 'root', '0'];
const VERSION_LINE = 'nginx version: nginx/1.31.11';

export function planNginx(words: readonly string[], context: ProgramContext): ProgramPlan {
  const typed = ['nginx', ...words].join(' ');
  const output = new ShellOutput();
  if (words.join(' ') === '-v') {
    output.error(VERSION_LINE);
    return ran(context, output, 0, 'Show the version');
  }
  const isCheck = words.includes('-t') && words.every((word) => word === '-t' || word === '-q');
  if (!isCheck) {
    return { kind: 'unsupported', what: typed };
  }
  if (!ROOT_NAMES.includes(context.user)) {
    return { kind: 'unsupported', what: `${typed} as another user than root` };
  }
  // Docker starts it after the start script of the image, which prints its own lines first.
  if (context.process.pid === 1) {
    return { kind: 'unsupported', what: `${typed} as the command of a new container` };
  }
  return planCheck(context, words.includes('-q'));
}

/** "-q" leaves out the good news only. */
function planCheck(context: ProgramContext, isQuiet: boolean): ProgramPlan {
  const { container, machine, nowMs } = context;
  const image = findImageOf(machine, container);
  if (image === undefined) {
    throw new Error(`Container ${container.name} has no image.`);
  }
  const config = checkNginxConfig(container, image);
  const output = new ShellOutput();
  switch (config.kind) {
    case 'unsupported':
      return { kind: 'unsupported', what: config.what };
    case 'valid':
      if (!isQuiet) {
        output.error(`nginx: the configuration file ${CONFIG_FILE} syntax is ok`);
        output.error(`nginx: configuration file ${CONFIG_FILE} test is successful`);
      }
      return ran(context, output, 0, 'Check the settings');
    case 'broken': {
      const pid = String(context.process.pid);
      output.error(`${formatNginxTime(nowMs)} [${config.level}] ${pid}#${pid}: ${config.message}`);
      output.error(`nginx: [${config.level}] ${config.message}`);
      output.error(`nginx: configuration file ${CONFIG_FILE} test failed`);
      return ran(context, output, 1, 'Check the settings');
    }
  }
}

function ran(
  { machine }: ProgramContext,
  output: ShellOutput,
  exitCode: number,
  title: string,
): ProgramPlan {
  const plan = planShellResult(machine, { output, exitCode, title });
  return { kind: 'ran', plan, runsForMs: 0 };
}
