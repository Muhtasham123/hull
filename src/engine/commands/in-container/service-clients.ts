import type { Container } from '../../types/machine';
import { planShellResult, ShellOutput } from '../shell-output';
import type { ProgramContext, ProgramPlan } from './programs';

/*
 * psql and redis-cli with the few answers that were recorded, in
 * docs/real-output/13-inside-containers.md and 08-containers.md. They talk to the server
 * of their own container, which answers once its log says it is ready.
 */

/** "psql -U postgres -c 'select 1'", with the space psql puts after the centred header. */
const SELECT_ONE = ' ?column? \n----------\n        1\n(1 row)\n\n';
const PSQL_SOCKETS: Readonly<Record<string, string>> = {
  alpine: '/run/postgresql/.s.PGSQL.5432',
  debian: '/var/run/postgresql/.s.PGSQL.5432',
};
/** The temporary server of the first start, and the real one after it. */
const SETUP_SERVER_READY = '[52] LOG:  database system is ready to accept connections';
const SERVER_READY = '[1] LOG:  database system is ready to accept connections';
const REDIS_READY = 'Ready to accept connections tcp';

export function planPsql(words: readonly string[], context: ProgramContext): ProgramPlan {
  const typed = ['psql', ...words].join(' ');
  const read = readPsqlWords(words, context);
  if (read === null || context.container.env['POSTGRES_USER'] !== undefined) {
    return { kind: 'unsupported', what: typed };
  }
  const socket =
    PSQL_SOCKETS[context.container.imageReference.includes('alpine') ? 'alpine' : 'debian'];
  const output = new ShellOutput();
  if (!hasLogged(context.container, SETUP_SERVER_READY, context.nowMs)) {
    output.error(
      `psql: error: connection to server on socket "${socket ?? ''}" failed: No such file or directory`,
    );
    output.error('\tIs the server running locally and accepting connections on that socket?');
    return ran(context, output, 2);
  }
  // While the first start sets the database up, its temporary server answers differently.
  if (!hasLogged(context.container, SERVER_READY, context.nowMs)) {
    return { kind: 'unsupported', what: `${typed} while postgres sets itself up` };
  }
  if (read.user !== 'postgres') {
    output.error(
      `psql: error: connection to server on socket "${socket ?? ''}" failed: FATAL:  role "${read.user}" does not exist`,
    );
    return ran(context, output, 2);
  }
  if (read.sql.trim().toLowerCase() !== 'select 1') {
    return { kind: 'unsupported', what: typed };
  }
  output.out(SELECT_ONE);
  return ran(context, output, 0);
}

/** "-U user -c sql" in either order; without -U, psql uses the name of the user it runs as. */
function readPsqlWords(
  words: readonly string[],
  context: ProgramContext,
): { user: string; sql: string } | null {
  let user = context.user === '' ? 'root' : context.user;
  let sql: string | null = null;
  for (let index = 0; index < words.length; index += 2) {
    const [flag, value] = [words[index], words[index + 1]];
    if (value === undefined) {
      return null;
    }
    if (flag === '-U') {
      user = value;
    } else if (flag === '-c') {
      sql = value;
    } else {
      return null;
    }
  }
  return sql === null ? null : { user, sql };
}

export function planRedisCli(words: readonly string[], context: ProgramContext): ProgramPlan {
  const isReady = hasLogged(context.container, REDIS_READY, context.nowMs);
  if (words.length !== 1 || words[0]?.toLowerCase() !== 'ping' || !isReady) {
    return { kind: 'unsupported', what: ['redis-cli', ...words].join(' ') };
  }
  const output = new ShellOutput();
  output.out('PONG\n');
  return ran(context, output, 0);
}

/** True once the container's main process has logged the text, since it last started. */
function hasLogged(container: Container, text: string, nowMs: number): boolean {
  const startedAtMs = container.startedAtMs ?? Number.POSITIVE_INFINITY;
  return container.logs.some(
    (line) => line.atMs >= startedAtMs && line.atMs <= nowMs && line.text.includes(text),
  );
}

function ran(context: ProgramContext, output: ShellOutput, exitCode: number): ProgramPlan {
  const plan = planShellResult(context.machine, { output, exitCode, title: 'Run' });
  return { kind: 'ran', plan, runsForMs: 0 };
}
