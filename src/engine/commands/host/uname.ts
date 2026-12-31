import { HOST_KERNEL } from '../../behaviours/host-kernel';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

/*
 * "uname" tells about the kernel. In a container it asks the kernel of the computer, so
 * only the name of the computer differs. Copied from docs/real-output/20-uname.md.
 */

/** What an image's own "uname" says in its own way. */
export interface UnameStyle {
  /** What "-o" prints. */
  system: string;
  /** Ubuntu's "-a" also names the processor and the hardware platform. */
  timesMachineInAll: 1 | 3;
}

export const UBUNTU_UNAME: UnameStyle = { system: 'GNU/Linux', timesMachineInAll: 3 };
export const DEBIAN_UNAME: UnameStyle = { system: 'GNU/Linux', timesMachineInAll: 1 };
export const ALPINE_UNAME: UnameStyle = { system: 'Linux', timesMachineInAll: 1 };

/** The letters in the order in which "uname" prints their facts. */
const LETTERS = ['s', 'n', 'r', 'v', 'm', 'o'] as const;
type Letter = (typeof LETTERS)[number];

export const unameCommand: ShellCommand = {
  name: 'uname',
  plan: (words, context) => planUname(words, context, UBUNTU_UNAME),
};

export function planUname(
  words: readonly string[],
  context: ShellCommandContext,
  style: UnameStyle,
): CommandPlan {
  const asked = readLetters(words);
  if (asked === null) {
    return planUnsupported(context.machine, ['uname', ...words].join(' '));
  }
  const machineText = Array(asked.isAll ? style.timesMachineInAll : 1)
    .fill(HOST_KERNEL.machine)
    .join(' ');
  const facts: Readonly<Record<Letter, string>> = {
    s: HOST_KERNEL.name,
    n: context.hostname,
    r: HOST_KERNEL.release,
    v: HOST_KERNEL.version,
    m: machineText,
    o: style.system,
  };
  const output = new ShellOutput();
  const shown = LETTERS.filter((letter) => asked.letters.has(letter));
  output.out(`${shown.map((letter) => facts[letter]).join(' ')}\n`);
  return planShellResult(context.machine, {
    output,
    exitCode: 0,
    title: 'Ask the kernel',
    narration: 'The program asks the Linux kernel it runs on for its name and version.',
  });
}

/** The letters of "-a", "-sr" or "-s -r". Null when one of the words is something else. */
function readLetters(words: readonly string[]): { letters: Set<string>; isAll: boolean } | null {
  if (words.some((word) => !/^-[asnrvmo]+$/.test(word))) {
    return null;
  }
  const letters = new Set(words.flatMap((word) => [...word.slice(1)]));
  if (letters.has('a')) {
    return { letters: new Set(LETTERS), isAll: true };
  }
  return { letters: letters.size === 0 ? new Set(['s']) : letters, isAll: false };
}
