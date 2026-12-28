/*
 * Reads the list of flags from a recorded Docker help text. The simulator supports only
 * some of them, but knowing them all lets it say "not supported yet" for a real flag and
 * "unknown flag" only for a flag Docker does not have either.
 */

export interface KnownFlag {
  name: string;
  shortName?: string;
  takesValue: boolean;
}

/**
 * Matches "  -n, --last int        Show n last...", "      --gpus gpu-request  GPU..."
 * and "      --env-file stringArray  Specify...".
 * The word after the name, when there is one, is the type of its value.
 */
const FLAG_LINE =
  /^ {2}(?:-([A-Za-z0-9]), )? {0,4}--([a-z0-9][a-z0-9-]*)(?: ([a-z][A-Za-z0-9-]*))?(?: {2,}|$)/;

export function readKnownFlags(helpText: string): KnownFlag[] {
  const flags: KnownFlag[] = [];
  let isInOptions = false;
  for (const line of helpText.split('\n')) {
    // "Options:" and "Global Options:" start the lists of flags.
    if (/^([A-Z][a-z]+ )?Options:$/.test(line)) {
      isInOptions = true;
      continue;
    }
    if (line === '' || !line.startsWith(' ')) {
      isInOptions = false;
      continue;
    }
    const match = isInOptions ? FLAG_LINE.exec(line) : null;
    if (match === null) {
      continue;
    }
    const [, shortName, name = '', valueType] = match;
    flags.push({
      name,
      takesValue: valueType !== undefined,
      ...(shortName === undefined ? {} : { shortName }),
    });
  }
  return flags;
}
