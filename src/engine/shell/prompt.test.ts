import { LineSession } from '../testing/line-session';
import { getPrompt, getPromptParts } from './prompt';

describe('getPrompt', () => {
  it('shows the user, the computer and the directory on the host', () => {
    const session = new LineSession();
    expect(getPrompt(session.machine)).toBe('student@hull:~$ ');

    session.run('mkdir notes && cd notes');
    expect(getPrompt(session.machine)).toBe('student@hull:~/notes$ ');

    session.run('cd /');
    expect(getPrompt(session.machine)).toBe('student@hull:/$ ');
  });

  it("shows the directory and # in Alpine's sh, as recorded", () => {
    const session = new LineSession();
    session.run('docker pull alpine');
    session.run('docker run -it alpine sh');
    expect(getPrompt(session.machine)).toBe('/ # ');

    session.run('cd /etc');
    expect(getPrompt(session.machine)).toBe('/etc # ');

    session.run('cd /root');
    expect(getPrompt(session.machine)).toBe('~ # ');
  });

  it("shows root, the container's host name and the directory in Ubuntu's bash", () => {
    const session = new LineSession();
    session.run('docker pull ubuntu');
    session.run('docker run -it --hostname 6f8c76f9a47b ubuntu bash');
    expect(getPrompt(session.machine)).toBe('root@6f8c76f9a47b:/# ');
  });

  it("shows only # in Ubuntu's sh, which is dash", () => {
    const session = new LineSession();
    session.run('docker pull ubuntu');
    session.run('docker run -it ubuntu sh');
    expect(getPrompt(session.machine)).toBe('# ');
  });

  it('comes in parts, so that the shell can color them', () => {
    const session = new LineSession();
    expect(getPromptParts(session.machine)).toEqual([
      { kind: 'user', text: 'student@hull' },
      { kind: 'separator', text: ':' },
      { kind: 'directory', text: '~' },
      { kind: 'sign', text: '$' },
      { kind: 'separator', text: ' ' },
    ]);

    session.run('docker run -it alpine sh');
    expect(getPromptParts(session.machine).map((part) => part.kind)).toEqual([
      'directory',
      'separator',
      'sign',
      'separator',
    ]);
  });
});
