/*
 * The entries of bash's "help", copied from docs/real-output/05-shells.md, in bash's
 * order. That recording was 160 columns wide, so an entry cut there is known only up to
 * where it was cut: 77 characters in the first column, 76 in the second.
 */
export interface BashHelpEntry {
  text: string;
  /** True when the text goes on beyond what the recording showed. */
  isCut: boolean;
}

export const BASH_HELP_ENTRIES: readonly BashHelpEntry[] = [
  { text: 'job_spec [&]', isCut: false },
  { text: '(( expression ))', isCut: false },
  { text: '. filename [arguments]', isCut: false },
  { text: ':', isCut: false },
  { text: '[ arg... ]', isCut: false },
  { text: '[[ expression ]]', isCut: false },
  { text: 'alias [-p] [name[=value] ... ]', isCut: false },
  { text: 'bg [job_spec ...]', isCut: false },
  {
    text: 'bind [-lpsvPSVX] [-m keymap] [-f filename] [-q name] [-u name] [-r keyseq] [-',
    isCut: true,
  },
  { text: 'break [n]', isCut: false },
  { text: 'builtin [shell-builtin [arg ...]]', isCut: false },
  { text: 'caller [expr]', isCut: false },
  { text: 'case WORD in [PATTERN [| PATTERN]...) COMMANDS ;;]... esac', isCut: false },
  { text: 'cd [-L|[-P [-e]] [-@]] [dir]', isCut: false },
  { text: 'command [-pVv] command [arg ...]', isCut: false },
  {
    text: 'compgen [-abcdefgjksuv] [-o option] [-A action] [-G globpat] [-W wordlist] [-',
    isCut: true,
  },
  {
    text: 'complete [-abcdefgjksuv] [-pr] [-DEI] [-o option] [-A action] [-G globpat] [-',
    isCut: true,
  },
  { text: 'compopt [-o|+o option] [-DEI] [name ...]', isCut: false },
  { text: 'continue [n]', isCut: false },
  { text: 'coproc [NAME] command [redirections]', isCut: false },
  {
    text: 'declare [-aAfFgiIlnrtux] [name[=value] ...] or declare -p [-aAfFilnrtux] [nam',
    isCut: true,
  },
  { text: 'dirs [-clpv] [+N] [-N]', isCut: false },
  { text: 'disown [-h] [-ar] [jobspec ... | pid ...]', isCut: false },
  { text: 'echo [-neE] [arg ...]', isCut: false },
  { text: 'enable [-a] [-dnps] [-f filename] [name ...]', isCut: false },
  { text: 'eval [arg ...]', isCut: false },
  { text: 'exec [-cl] [-a name] [command [argument ...]] [redirection ...]', isCut: false },
  { text: 'exit [n]', isCut: false },
  { text: 'export [-fn] [name[=value] ...] or export -p', isCut: false },
  { text: 'false', isCut: false },
  { text: 'fc [-e ename] [-lnr] [first] [last] or fc -s [pat=rep] [command]', isCut: false },
  { text: 'fg [job_spec]', isCut: false },
  { text: 'for NAME [in WORDS ... ] ; do COMMANDS; done', isCut: false },
  { text: 'for (( exp1; exp2; exp3 )); do COMMANDS; done', isCut: false },
  { text: 'function name { COMMANDS ; } or name () { COMMANDS ; }', isCut: false },
  { text: 'getopts optstring name [arg ...]', isCut: false },
  { text: 'hash [-lr] [-p pathname] [-dt] [name ...]', isCut: false },
  { text: 'help [-dms] [pattern ...]', isCut: false },
  {
    text: 'history [-c] [-d offset] [n] or history -anrw [filename] or history -ps arg ',
    isCut: true,
  },
  {
    text: 'if COMMANDS; then COMMANDS; [ elif COMMANDS; then COMMANDS; ]... [ else COMM',
    isCut: true,
  },
  { text: 'jobs [-lnprs] [jobspec ...] or jobs -x command [args]', isCut: false },
  {
    text: 'kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigsp',
    isCut: true,
  },
  { text: 'let arg [arg ...]', isCut: false },
  { text: 'local [option] name[=value] ...', isCut: false },
  { text: 'logout [n]', isCut: false },
  {
    text: 'mapfile [-d delim] [-n count] [-O origin] [-s count] [-t] [-u fd] [-C callba',
    isCut: true,
  },
  { text: 'popd [-n] [+N | -N]', isCut: false },
  { text: 'printf [-v var] format [arguments]', isCut: false },
  { text: 'pushd [-n] [+N | -N | dir]', isCut: false },
  { text: 'pwd [-LP]', isCut: false },
  {
    text: 'read [-ers] [-a array] [-d delim] [-i text] [-n nchars] [-N nchars] [-p prom',
    isCut: true,
  },
  {
    text: 'readarray [-d delim] [-n count] [-O origin] [-s count] [-t] [-u fd] [-C call',
    isCut: true,
  },
  { text: 'readonly [-aAf] [name[=value] ...] or readonly -p', isCut: false },
  { text: 'return [n]', isCut: false },
  { text: 'select NAME [in WORDS ... ;] do COMMANDS; done', isCut: false },
  { text: 'set [-abefhkmnptuvxBCEHPT] [-o option-name] [--] [-] [arg ...]', isCut: false },
  { text: 'shift [n]', isCut: false },
  { text: 'shopt [-pqsu] [-o] [optname ...]', isCut: false },
  { text: 'source filename [arguments]', isCut: false },
  { text: 'suspend [-f]', isCut: false },
  { text: 'test [expr]', isCut: false },
  { text: 'time [-p] pipeline', isCut: false },
  { text: 'times', isCut: false },
  { text: 'trap [-lp] [[arg] signal_spec ...]', isCut: false },
  { text: 'true', isCut: false },
  { text: 'type [-afptP] name [name ...]', isCut: false },
  {
    text: 'typeset [-aAfFgiIlnrtux] name[=value] ... or typeset -p [-aAfFilnrtux] [name',
    isCut: true,
  },
  { text: 'ulimit [-SHabcdefiklmnpqrstuvxPRT] [limit]', isCut: false },
  { text: 'umask [-p] [-S] [mode]', isCut: false },
  { text: 'unalias [-a] name [name ...]', isCut: false },
  { text: 'unset [-f] [-v] [-n] [name ...]', isCut: false },
  { text: 'until COMMANDS; do COMMANDS-2; done', isCut: false },
  { text: 'variables - Names and meanings of some shell variables', isCut: false },
  { text: 'wait [-fn] [-p var] [id ...]', isCut: false },
  { text: 'while COMMANDS; do COMMANDS-2; done', isCut: false },
  { text: '{ COMMANDS ; }', isCut: false },
];

/**
 * Two columns, each half the terminal wide, as bash's "help" prints them. bash cuts an
 * entry that does not fit and puts ">" in its last place.
 */
export function formatBashHelp(terminalColumns: number): string[] {
  const columnWidth = Math.floor(terminalColumns / 2);
  const rowCount = Math.ceil(BASH_HELP_ENTRIES.length / 2);
  const rows: string[] = [];
  for (let row = 0; row < rowCount; row += 1) {
    const left = fitEntry(row, columnWidth - 3);
    const right =
      BASH_HELP_ENTRIES[row + rowCount] === undefined
        ? null
        : fitEntry(row + rowCount, columnWidth - 4);
    rows.push(right === null ? left : left.padEnd(columnWidth) + right);
  }
  return rows;
}

/** An entry in "room" characters, with bash's mark for a long one. */
function fitEntry(index: number, room: number): string {
  const entry = BASH_HELP_ENTRIES[index];
  if (entry === undefined) {
    return '';
  }
  const isLong = entry.isCut || entry.text.length >= room;
  return ` ${entry.text.slice(0, room)}${isLong ? '>' : ''}`;
}
