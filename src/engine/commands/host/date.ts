import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * The clock of the simulated computer and of every image is set to UTC, so "date" and "date -u"
 * print the same. Recorded for the images in docs/real-output/30-again-files-and-help.md.
 */
export const dateCommand: ShellCommand = {
  name: 'date',
  plan: (words, context) => {
    const isPlain = words.length === 0 || (words.length === 1 && words[0] === '-u');
    // Only some images know other time zones, and that was not recorded.
    const isInUtc = ['', 'UTC'].includes(context.env['TZ'] ?? '');
    const isSupported = isPlain && isInUtc;
    if (!isSupported) {
      return planUnsupported(context.machine, ['date', ...words].join(' '));
    }
    const output = new ShellOutput();
    output.out(`${formatDate(context.nowMs)}\n`);
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Print date' });
  },
};

/** "Sun Dec 27 21:22:03 UTC 2026", GNU date's default form. */
export function formatDate(nowMs: number): string {
  const date = new Date(nowMs);
  const day = DAY_NAMES[date.getUTCDay()] ?? '';
  const month = MONTH_NAMES[date.getUTCMonth()] ?? '';
  const dayOfMonth = String(date.getUTCDate()).padStart(2);
  const time = [date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds()]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
  return `${day} ${month} ${dayOfMonth} ${time} UTC ${date.getUTCFullYear()}`;
}
