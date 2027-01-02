import type { RecordedLog } from './log-times';

/** What one postgres image logs in each part of its life. */
export interface PostgresLogs {
  start: RecordedLog;
  terminalStart: RecordedLog;
  restart: RecordedLog;
  recovery: RecordedLog;
  stop: RecordedLog;
}
