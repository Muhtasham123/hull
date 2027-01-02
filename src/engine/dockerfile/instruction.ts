/** What a Dockerfile says, line by line, before its variables are filled in. */

/** "RUN npm ci" is run by a shell. "RUN ["npm", "ci"]" starts the program itself. */
export type CommandForm = { kind: 'shell'; line: string } | { kind: 'exec'; words: string[] };

/** "PORT=3000". The value of "ARG PORT" is null. Quotes and variables are still in it. */
export interface NameAndValue {
  name: string;
  value: string | null;
}

export interface HealthcheckOptions {
  intervalMs: number;
  timeoutMs: number;
  startPeriodMs: number;
  retries: number;
}

export type InstructionContent =
  | { kind: 'from'; image: string; stageName: string | null }
  | { kind: 'run' | 'cmd' | 'entrypoint'; command: CommandForm }
  | {
      kind: 'copy' | 'add';
      sources: string[];
      destination: string;
      /** "--from": a stage by name or number, or an image. */
      from: string | null;
      chown: string | null;
    }
  | { kind: 'env' | 'arg' | 'label'; pairs: NameAndValue[] }
  | { kind: 'workdir'; value: string }
  | { kind: 'user' | 'stopsignal'; value: string }
  | { kind: 'expose' | 'volume'; values: string[] }
  | { kind: 'shell'; words: string[] }
  /** The command is null for "HEALTHCHECK NONE". */
  | { kind: 'healthcheck'; command: CommandForm | null; options: HealthcheckOptions };

export interface SourceRange {
  /** The first line of the file is 1. */
  startLine: number;
  endLine: number;
}

export type Instruction = InstructionContent &
  SourceRange & {
    /** As it was written, such as "from". */
    typedKeyword: string;
    /** The whole instruction on one line, such as "COPY . .". */
    text: string;
  };

/** Why a Dockerfile cannot be built, in Docker's words. */
export interface DockerfileError {
  message: string;
  /** Null when the mistake is not in a line, as in an empty file. */
  range: SourceRange | null;
}

export type DockerfileReading =
  | { kind: 'read'; instructions: Instruction[] }
  | { kind: 'wrong'; error: DockerfileError }
  /** Right for Docker, but not simulated. */
  | { kind: 'unsupported'; what: string };
