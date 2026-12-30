/*
 * Connects the Insert buttons in the lesson text with the shell. The two are separate parts
 * of the page, and the text is there first, so a command can wait here for the shell.
 */

/** Puts the command at the prompt. False when it has to wait until the prompt is back. */
type InsertListener = (command: string) => boolean;

let listener: InsertListener | null = null;
let waitingCommand: string | null = null;

/** Returns true when the command is at the prompt now. It never runs the command. */
export function insertCommand(command: string): boolean {
  if (listener === null) {
    waitingCommand = command;
    return false;
  }
  return listener(command);
}

/** The shell calls this once it can take commands, until the returned function is called. */
export function onInsertCommand(newListener: InsertListener): () => void {
  listener = newListener;
  if (waitingCommand !== null) {
    const command = waitingCommand;
    waitingCommand = null;
    newListener(command);
  }
  return () => {
    if (listener === newListener) {
      listener = null;
    }
  };
}
