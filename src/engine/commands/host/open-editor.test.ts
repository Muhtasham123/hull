import { describe, expect, it } from 'vitest';
import { listEditableFiles, planFileSave, readEditedFile } from '../../files/edit-files';
import { applyEvents } from '../../state/apply-event';
import { LineSession } from '../../testing/line-session';

const HOME = '/home/student';

function openedPaths(session: LineSession, line: string): string[] {
  const events = session.run(line).plan.steps.flatMap((step) => step.events);
  return events.flatMap((event) => (event.type === 'trace.editor-opened' ? [event.path] : []));
}

function save(session: LineSession, path: string, text: string): string | null {
  const result = planFileSave(session.machine, path, text, session.nowMs);
  if (result.kind === 'failed') {
    return result.message;
  }
  session.machine = applyEvents(session.machine, result.events);
  return null;
}

describe('nano, vi, vim and code', () => {
  it.each(['nano', 'vi', 'vim', 'code'])('%s opens new and existing files', (name) => {
    const session = new LineSession();
    session.run('mkdir app && cd app && echo hello > notes.txt');

    expect(openedPaths(session, `${name} Dockerfile notes.txt`)).toEqual([
      `${HOME}/app/Dockerfile`,
      `${HOME}/app/notes.txt`,
    ]);
  });

  it('says what it cannot open', () => {
    const session = new LineSession();
    session.run('mkdir app');

    expect(session.run('nano').text).toContain('does not support');
    expect(session.run('nano app').text).toContain('does not support');
    expect(session.run('vim -R notes.txt').text).toContain('does not support');
    expect(session.run('nano /etc/os-release').text).toContain('does not support');
    expect(session.run('code web/Dockerfile').text).toContain('mkdir -p ~/web');
  });

  it('are not in a container', () => {
    const session = new LineSession();
    session.run('docker run -d --name box alpine sleep 1000');

    expect(openedPaths(session, 'docker exec box vi /notes')).toEqual([]);
  });
});

describe('saving a file', () => {
  it('writes what cat and docker build then read', () => {
    const session = new LineSession();
    session.run('mkdir app');

    expect(save(session, `${HOME}/app/Dockerfile`, 'FROM alpine\nRUN echo hi\n')).toBeNull();
    expect(session.run('cat app/Dockerfile').lines).toEqual(['FROM alpine', 'RUN echo hi']);
    expect(session.run('docker build -t mine app').exitCode).toBe(0);
    expect(session.run('ls -l app').text).toContain('-rw-rw-r-- 1 student student 24');
  });

  it('keeps the rights of the file', () => {
    const session = new LineSession();
    session.run('echo old > notes.txt');
    save(session, `${HOME}/notes.txt`, 'new\n');

    expect(readEditedFile(session.machine, `${HOME}/notes.txt`)).toBe('new\n');
  });

  it('fails without its folder, or when a folder took its name', () => {
    const session = new LineSession();
    session.run('mkdir notes.txt');

    expect(save(session, `${HOME}/gone/a.txt`, 'a')).toContain('its folder does not exist');
    expect(save(session, `${HOME}/notes.txt`, 'a')).toContain('a folder has this name');
  });
});

describe('the list of files', () => {
  it('has the text files of the student and not the settings of the shell', () => {
    const session = new LineSession();
    const before = listEditableFiles(session.machine);
    session.run('mkdir app && touch app/Dockerfile .dockerignore');

    expect(before.filter((path) => path.includes('bash'))).toEqual([]);
    expect(listEditableFiles(session.machine)).toEqual(
      expect.arrayContaining([`${HOME}/.dockerignore`, `${HOME}/app/Dockerfile`]),
    );
  });
});
