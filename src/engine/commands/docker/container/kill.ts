import { isContainerUp } from '../../../state/selectors';
import type { CommandDefinition } from '../../../types/command';
import { addStopSteps } from './container-lifecycle';
import { planEachContainer } from './each-container';

/** Signal names Linux knows, with or without "SIG", as "docker kill -s" accepts them. */
const SIGNAL_NAMES = [
  'HUP',
  'INT',
  'QUIT',
  'ILL',
  'TRAP',
  'ABRT',
  'BUS',
  'FPE',
  'KILL',
  'USR1',
  'SEGV',
  'USR2',
  'PIPE',
  'ALRM',
  'TERM',
  'STKFLT',
  'CHLD',
  'CONT',
  'STOP',
  'TSTP',
  'TTIN',
  'TTOU',
  'URG',
  'XCPU',
  'XFSZ',
  'VTALRM',
  'PROF',
  'WINCH',
  'IO',
  'PWR',
  'SYS',
];
const KILL_SIGNALS = new Set(['KILL', 'SIGKILL', '9']);

export const killCommand: CommandDefinition = {
  path: ['docker', 'container', 'kill'],
  completes: 'containers',
  aliases: [['docker', 'kill']],
  summary: 'Kill one or more running containers',
  usage: 'docker container kill [OPTIONS] CONTAINER [CONTAINER...]',
  options: [{ name: 'signal', shortName: 's', kind: 'text', description: 'Signal to send' }],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) => {
    const signal = typeof parsed.options['signal'] === 'string' ? parsed.options['signal'] : 'KILL';
    return planEachContainer(
      parsed.arguments,
      context,
      (builder, container, typed) => {
        if (!isKnownSignal(signal)) {
          return {
            kind: 'failed',
            message: `Error response from daemon: cannot kill container: ${typed}: invalid signal: ${signal}`,
          };
        }
        if (!isContainerUp(container)) {
          return {
            kind: 'failed',
            message: `Error response from daemon: cannot kill container: ${typed}: container ${container.id} is not running`,
          };
        }
        if (!KILL_SIGNALS.has(signal.toUpperCase())) {
          return { kind: 'unsupported', what: `docker kill -s ${signal}` };
        }
        addStopSteps(builder, container.id, context.nowMs + builder.elapsedMs, 'kill');
        return { kind: 'done', printed: typed };
      },
      {
        describeMissing: (typed) =>
          `Error response from daemon: cannot kill container: ${typed}: No such container: ${typed}`,
      },
    );
  },
};

function isKnownSignal(signal: string): boolean {
  const upper = signal.toUpperCase().replace(/^SIG/, '');
  const number = Number(signal);
  return SIGNAL_NAMES.includes(upper) || (Number.isInteger(number) && number >= 1 && number <= 64);
}
