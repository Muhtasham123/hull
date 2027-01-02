import { LineSession } from '../testing/line-session';
import { suggestCompletions } from './suggest-completions';

function hostWithNginx(): LineSession {
  const session = new LineSession();
  session.run('docker pull nginx:alpine');
  session.run('docker run -d --name web -p 8080:80 nginx:alpine');
  session.run('mkdir notes && touch notes/todo.txt');
  return session;
}

function candidatesFor(session: LineSession, text: string): string[] {
  return suggestCompletions(text, session.machine).candidates;
}

describe('suggestCompletions', () => {
  it('completes the command name and says where the word starts', () => {
    const session = hostWithNginx();

    expect(suggestCompletions('doc', session.machine)).toEqual({
      wordStart: 0,
      candidates: ['docker'],
      sharedStart: 'docker',
    });
    expect(candidatesFor(session, '')).toEqual(expect.arrayContaining(['cat', 'docker', 'ls']));
  });

  it("offers the next word of Docker's simulated commands only", () => {
    const session = hostWithNginx();

    expect(suggestCompletions('docker im', session.machine)).toEqual({
      wordStart: 7,
      candidates: ['image', 'images'],
      sharedStart: 'image',
    });
    expect(candidatesFor(session, 'docker image ')).toEqual([
      'build',
      'history',
      'inspect',
      'list',
      'load',
      'ls',
      'prune',
      'pull',
      'remove',
      'rm',
      'save',
      'tag',
    ]);
    expect(candidatesFor(session, 'docker container st')).toEqual(['start', 'stats', 'stop']);
  });

  it('offers the options of the typed command', () => {
    const session = hostWithNginx();

    expect(candidatesFor(session, 'docker logs --t')).toEqual(['--tail', '--timestamps']);
    expect(candidatesFor(session, 'docker container rm --')).toEqual([
      '--force',
      '--help',
      '--volumes',
    ]);
  });

  it('offers containers, local images and the images of the simulated registry', () => {
    const session = hostWithNginx();

    expect(candidatesFor(session, 'docker stop w')).toEqual(['web']);
    expect(candidatesFor(session, 'docker rm web ')).toEqual(['web']);
    expect(candidatesFor(session, 'docker run -d -p 8081:80 --name two ng')).toEqual([
      'nginx:alpine',
    ]);
    expect(candidatesFor(session, 'docker pull redi')).toEqual(
      expect.arrayContaining(['redis', 'redis:alpine']),
    );
  });

  it('helps to type a build: folders, the Dockerfile and the options', () => {
    const session = hostWithNginx();

    expect(candidatesFor(session, 'docker bui')).toEqual(['build', 'builder', 'buildx']);
    expect(candidatesFor(session, 'docker builder ')).toEqual(['build', 'prune']);
    expect(candidatesFor(session, 'docker build -t app ')).toEqual(['notes/']);
    expect(candidatesFor(session, 'docker build -t app -f notes/')).toEqual(['notes/todo.txt']);
    expect(candidatesFor(session, 'docker build --no')).toEqual(['--no-cache']);
    expect(candidatesFor(session, 'docker build -t ')).toEqual([]);
  });

  it('offers containers to commit, images to save and files to load', () => {
    const session = hostWithNginx();

    expect(candidatesFor(session, 'docker commit -m note ')).toEqual(['web']);
    expect(candidatesFor(session, 'docker commit web ')).toEqual([]);
    expect(candidatesFor(session, 'docker save -o notes/')).toEqual(['notes/todo.txt']);
    expect(candidatesFor(session, 'docker save -o all.tar ')).toEqual(['nginx:alpine']);
    expect(candidatesFor(session, 'docker load --input notes/')).toEqual(['notes/todo.txt']);
    expect(candidatesFor(session, 'docker run --env-file notes/')).toEqual(['notes/todo.txt']);
  });

  it('offers nothing where a value or a command for the container goes', () => {
    const session = hostWithNginx();

    expect(candidatesFor(session, 'docker run --name ')).toEqual([]);
    expect(candidatesFor(session, 'docker run nginx:alpine ')).toEqual([]);
    expect(candidatesFor(session, 'docker rename web ')).toEqual([]);
  });

  it('completes paths, directories only after cd, and hidden files once a dot is typed', () => {
    const session = hostWithNginx();

    expect(candidatesFor(session, 'cat no')).toEqual(['notes/']);
    expect(candidatesFor(session, 'cat notes/')).toEqual(['notes/todo.txt']);
    expect(candidatesFor(session, 'cd ')).toEqual(['notes/']);
    expect(candidatesFor(session, 'ls .b')).toEqual(['.bash_logout', '.bashrc']);
    expect(candidatesFor(session, 'echo hi > notes/t')).toEqual(['notes/todo.txt']);
    expect(candidatesFor(session, 'ls /ho')).toEqual(['/home/']);
  });

  it('starts again after a pipe or a list operator', () => {
    const session = hostWithNginx();

    expect(suggestCompletions('docker ps && docker sto', session.machine)).toEqual({
      wordStart: 20,
      candidates: ['stop'],
      sharedStart: 'stop',
    });
    expect(candidatesFor(session, 'docker ps | gr')).toEqual(['grep']);
  });

  it("offers the container's own programs inside its shell", () => {
    const session = new LineSession();
    session.run('docker pull alpine');
    session.run('docker run -it --name box alpine sh');

    const names = candidatesFor(session, '');
    expect(names).toEqual(expect.arrayContaining(['cd', 'exit', 'ls', 'sh']));
    expect(names).not.toContain('docker');
    expect(names).not.toContain('bash');
    expect(candidatesFor(session, 'cd et')).toEqual(['etc/']);
  });
});
