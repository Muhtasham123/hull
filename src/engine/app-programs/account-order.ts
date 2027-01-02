/* What the student asks of "adduser", "addgroup", "useradd" and "groupadd". */

export type AccountOrder =
  | {
      kind: 'user';
      /** Who does it: they differ in what they print and copy. */
      program: 'busybox' | 'debian-adduser' | 'useradd';
      name: string;
      isSystem: boolean;
      id: number | null;
      groupName: string | null;
      home: string;
      makesHome: boolean;
      shell: string;
      comment: string;
    }
  | { kind: 'group'; name: string; isSystem: boolean; id: number | null }
  /** "addgroup USER GROUP" */
  | { kind: 'member'; user: string; name: string };

/** Options that take a value, and those that do not, each with the meaning it has here. */
interface OptionNames {
  values: Readonly<Record<string, string>>;
  flags: Readonly<Record<string, string>>;
}

const BUSYBOX_USER: OptionNames = {
  values: { '-h': 'home', '-g': 'comment', '-s': 'shell', '-G': 'group', '-u': 'id' },
  flags: { '-D': 'no-password', '-S': 'system', '-H': 'no-home' },
};
const BUSYBOX_GROUP: OptionNames = { values: { '-g': 'id' }, flags: { '-S': 'system' } };
const DEBIAN_ADDUSER: OptionNames = {
  values: { '--gecos': 'comment' },
  flags: { '--disabled-password': 'no-password' },
};
const USERADD: OptionNames = {
  values: {
    '-g': 'group',
    '--gid': 'group',
    '-u': 'id',
    '--uid': 'id',
    '-s': 'shell',
    '--shell': 'shell',
  },
  flags: {
    '-m': 'home',
    '--create-home': 'home',
    '-r': 'system',
    '--system': 'system',
    '-M': 'no-home',
    '--no-create-home': 'no-home',
  },
};
const GROUPADD: OptionNames = {
  values: { '-g': 'id', '--gid': 'id' },
  flags: { '-r': 'system', '--system': 'system' },
};

const ACCOUNT_NAME = /^[a-z_][a-z0-9_-]*$/;

/** Null for an option or a name that the simulator does not know. */
export function readAccountOrder(program: string, words: readonly string[]): AccountOrder | null {
  switch (program) {
    case 'adduser':
      // BusyBox's has only short options, and Debian's only long ones.
      return (
        readUser('busybox', words, BUSYBOX_USER) ??
        readUser('debian-adduser', words, DEBIAN_ADDUSER)
      );
    case 'useradd':
      return readUser('useradd', words, USERADD);
    case 'addgroup':
      return readGroup(words, BUSYBOX_GROUP);
    case 'groupadd':
      return readGroup(words, GROUPADD);
    default:
      return null;
  }
}

interface ReadWords {
  values: ReadonlyMap<string, string>;
  flags: ReadonlySet<string>;
  names: string[];
}

function readUser(
  program: Extract<AccountOrder, { kind: 'user' }>['program'],
  words: readonly string[],
  options: OptionNames,
): AccountOrder | null {
  const read = readWords(words, options);
  const [name, ...others] = read?.names ?? [];
  if (read === null || name === undefined || others.length > 0) {
    return null;
  }
  const { values, flags } = read;
  const isSystem = flags.has('system');
  const id = readId(values);
  if (id === 'bad' || asksForPassword(program, flags)) {
    return null;
  }
  const typed = { groupName: values.get('group') ?? null, id, isSystem };
  const defaults = {
    home: `/home/${name}`,
    makesHome: program === 'useradd' ? flags.has('home') : !flags.has('no-home'),
    shell: defaultShell(program, isSystem),
    comment: program === 'debian-adduser' ? ',,,' : '',
  };
  return { kind: 'user', program, name, ...typed, ...defaults, ...typedTexts(program, values) };
}

/** "adduser" asks for a password, which the simulator cannot answer, unless an option says no. */
function asksForPassword(program: string, flags: ReadonlySet<string>): boolean {
  return program !== 'useradd' && !flags.has('no-password') && !flags.has('system');
}

/** What the student chose in place of the defaults. */
function typedTexts(program: string, values: ReadonlyMap<string, string>) {
  const home = values.get('home');
  const shell = values.get('shell');
  const comment = program === 'busybox' ? values.get('comment') : undefined;
  return {
    ...(home !== undefined && { home }),
    ...(shell !== undefined && { shell }),
    ...(comment !== undefined && { comment }),
  };
}

function defaultShell(program: string, isSystem: boolean): string {
  if (program === 'debian-adduser') {
    return '/bin/bash';
  }
  return program === 'busybox' && isSystem ? '/sbin/nologin' : '/bin/sh';
}

function readGroup(words: readonly string[], options: OptionNames): AccountOrder | null {
  const read = readWords(words, options);
  const [first, second, ...others] = read?.names ?? [];
  if (read === null || first === undefined || others.length > 0) {
    return null;
  }
  if (second !== undefined) {
    return options === BUSYBOX_GROUP ? { kind: 'member', user: first, name: second } : null;
  }
  const id = readId(read.values);
  return id === 'bad'
    ? null
    : { kind: 'group', name: first, isSystem: read.flags.has('system'), id };
}

function readId(values: ReadonlyMap<string, string>): number | null | 'bad' {
  const text = values.get('id');
  if (text === undefined) {
    return null;
  }
  return /^\d+$/.test(text) ? Number(text) : 'bad';
}

function readWords(words: readonly string[], { values, flags }: OptionNames): ReadWords | null {
  const read = {
    values: new Map<string, string>(),
    flags: new Set<string>(),
    names: [] as string[],
  };
  const waiting = words.flatMap((word) => splitWord(word, flags));
  for (let word = waiting.shift(); word !== undefined; word = waiting.shift()) {
    const valueName = values[word];
    const flagName = flags[word];
    if (valueName !== undefined) {
      const value = waiting.shift();
      if (value === undefined) {
        return null;
      }
      read.values.set(valueName, value);
    } else if (flagName !== undefined) {
      read.flags.add(flagName);
    } else if (ACCOUNT_NAME.test(word)) {
      read.names.push(word);
    } else {
      return null;
    }
  }
  return read;
}

/** "--gid=5" has its value inside, and "-DH" is two options. */
function splitWord(word: string, flags: OptionNames['flags']): string[] {
  if (/^--\w[\w-]*=/.test(word)) {
    const sign = word.indexOf('=');
    return [word.slice(0, sign), word.slice(sign + 1)];
  }
  const letters = /^-([A-Za-z]{2,})$/.exec(word)?.[1];
  const options = [...(letters ?? '')].map((letter) => `-${letter}`);
  const areAllFlags = options.length > 0 && options.every((option) => flags[option] !== undefined);
  // The last letter may be an option with a value, as in "-SG ops web".
  const areFlagsBeforeLast = options.slice(0, -1).every((option) => flags[option] !== undefined);
  return areAllFlags || (options.length > 1 && areFlagsBeforeLast) ? options : [word];
}
