/*
 * What "curl --help" prints. Each version has a text of its own, and newer ones fit the list of
 * categories to the terminal. Recorded in docs/real-output/30-again-files-and-help.md.
 */

const USAGE = 'Usage: curl [options...] <url>';

/** Version 8.5.0, on the simulated computer and in ubuntu:24.04. */
const UBUNTU_24_04_HELP: readonly string[] = [
  'Usage: curl [options...] <url>',
  ' -d, --data <data>          HTTP POST data',
  ' -f, --fail                 Fail fast with no output on HTTP errors',
  ' -h, --help <category>      Get help for commands',
  ' -i, --include              Include protocol response headers in the output',
  ' -o, --output <file>        Write to file instead of stdout',
  ' -O, --remote-name          Write output to a file named as the remote file',
  ' -s, --silent               Silent mode',
  ' -T, --upload-file <file>   Transfer local FILE to destination',
  ' -u, --user <user:password> Server user and password',
  ' -A, --user-agent <name>    Send User-Agent <name> to server',
  ' -v, --verbose              Make the operation more talkative',
  ' -V, --version              Show version number and quit',
  '',
  'This is not the full help, this menu is stripped into categories.',
  'Use "--help category" to get an overview of all categories.',
  'For all options use the manual or "--help all".',
];

interface NewerHelp {
  options: readonly string[];
  categories: string;
}

const DEBIAN_HELP: NewerHelp = {
  options: [
    ' -d, --data <data>           HTTP POST data',
    ' -f, --fail                  Fail fast with no output on HTTP errors',
    ' -h, --help <subject>        Get help for commands',
    ' -o, --output <file>         Write to file instead of stdout',
    ' -O, --remote-name           Write output to file named as remote file',
    ' -i, --show-headers          Show response headers in output',
    ' -s, --silent                Silent mode',
    ' -T, --upload-file <file>    Transfer local FILE to destination',
    ' -u, --user <user:password>  Server user and password',
    ' -A, --user-agent <name>     Send User-Agent <name> to server',
    ' -v, --verbose               Make the operation more talkative',
    ' -V, --version               Show version number and quit',
  ],
  categories:
    'auth connection curl deprecated dns file ftp global http imap ldap output pop3 post proxy scp sftp smtp ssh telnet tftp timeout tls upload verbose',
};

const ALPINE_HELP: NewerHelp = {
  options: [
    ' -d, --data <data>            Post data',
    ' -f, --fail                   Fail fast with no output on HTTP errors',
    ' -I, --head                   Show document info only',
    ' -H, --header <header/@file>  Pass custom header(s) to server',
    ' -h, --help <subject>         Get help for commands',
    ' -o, --output <file>          Write to file instead of stdout',
    ' -O, --remote-name            Write output to file named as remote file',
    ' -i, --show-headers           Show response headers in output',
    ' -s, --silent                 Silent mode',
    ' -T, --upload-file <file>     Transfer local FILE to destination',
    ' -u, --user <user:password>   Server user and password',
    ' -A, --user-agent <name>      Send User-Agent <name> to server',
    ' -v, --verbose                Make the operation more talkative',
    ' -V, --version                Show version number and quit',
  ],
  categories:
    'auth connection curl deprecated dns file ftp global http imap ldap mqtt output pop3 post proxy scp sftp smtp ssh telnet tftp timeout tls upload verbose',
};

const NEWER_HELP: Readonly<Record<string, NewerHelp>> = {
  '8.24.0': ALPINE_HELP,
  '8.23.0': ALPINE_HELP,
  '8.18.0': DEBIAN_HELP,
  '8.14.1': DEBIAN_HELP,
};

/** The lines for a version of curl, or null for one that was not recorded. */
export function formatCurlHelp(version: string, terminalColumns: number): readonly string[] | null {
  if (version === '8.5.0') {
    return UBUNTU_24_04_HELP;
  }
  const help = NEWER_HELP[version];
  if (help === undefined) {
    return null;
  }
  return [
    USAGE,
    ...help.options,
    '',
    'This is not the full help; this menu is split into categories.',
    'Use "--help category" to get an overview of all categories, which are:',
    ...fitCategories(help.categories.split(' '), terminalColumns),
    'Use "--help all" to list all options',
    'Use "--help [option]" to view documentation for a given option',
  ];
}

/** As many names in a line as fit. curl leaves a space behind each comma, also the last. */
function fitCategories(names: readonly string[], terminalColumns: number): string[] {
  const lines: string[] = [];
  let line = '';
  names.forEach((name, index) => {
    const isLast = index === names.length - 1;
    const text = isLast ? `${name}.` : `${name}, `;
    if (line !== '' && line.length + text.length >= terminalColumns) {
      lines.push(line);
      line = '';
    }
    line += text;
  });
  return [...lines, line];
}
