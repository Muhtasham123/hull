import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

/*
 * "printf" with the parts the lessons use: backslash escapes and "%s". As in bash, the
 * format is used again while arguments are left. Other conversions, such as "%d", say
 * the simulator lacks them.
 */

const ESCAPES: Readonly<Record<string, string>> = { n: '\n', t: '\t', '\\': '\\' };

export const printfCommand: ShellCommand = {
  name: 'printf',
  plan: (words, context) => {
    const [format, ...values] = words;
    if (format === undefined || /%[^s%]/.test(format.replaceAll('%%', ''))) {
      return planUnsupported(context.machine, ['printf', ...words].join(' '));
    }
    const text = formatAll(format, values);
    if (text === null) {
      return planUnsupported(context.machine, ['printf', ...words].join(' '));
    }
    const output = new ShellOutput();
    output.out(text);
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Print text' });
  },
};

function formatAll(format: string, values: readonly string[]): string | null {
  const slots = format.replaceAll('%%', '').split('%s').length - 1;
  let remaining = [...values];
  let text = '';
  do {
    const used = remaining.slice(0, slots);
    remaining = remaining.slice(slots);
    const once = formatOnce(format, used);
    if (once === null) {
      return null;
    }
    text += once;
  } while (remaining.length > 0 && slots > 0);
  return text;
}

function formatOnce(format: string, values: readonly string[]): string | null {
  let text = '';
  let valueIndex = 0;
  for (let index = 0; index < format.length; index += 1) {
    const character = format[index] ?? '';
    const next = format[index + 1] ?? '';
    if (character === '\\') {
      const escaped = ESCAPES[next];
      if (escaped === undefined) {
        return null;
      }
      text += escaped;
      index += 1;
    } else if (character === '%') {
      text += next === '%' ? '%' : (values[valueIndex] ?? '');
      valueIndex += next === '%' ? 0 : 1;
      index += 1;
    } else {
      text += character;
    }
  }
  return text;
}
