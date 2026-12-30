import { insertCommand, onInsertCommand } from './insert-command';

describe('insertCommand', () => {
  it('gives the command to the shell and says whether it is at the prompt', () => {
    const taken: string[] = [];
    const stop = onInsertCommand((command) => {
      taken.push(command);
      return taken.length === 1;
    });
    expect(insertCommand('docker ps')).toBe(true);
    expect(insertCommand('docker images')).toBe(false);
    expect(taken).toEqual(['docker ps', 'docker images']);
    stop();
  });

  it('keeps the newest command until the shell is there, and gives it once', () => {
    expect(insertCommand('docker ps')).toBe(false);
    expect(insertCommand('docker images')).toBe(false);
    const taken: string[] = [];
    const listen = () =>
      onInsertCommand((command) => {
        taken.push(command);
        return true;
      });
    listen()();
    listen()();
    expect(taken).toEqual(['docker images']);
  });
});
