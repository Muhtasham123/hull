/** Changes a mode such as "-rw-r--r--" as "chmod 755" or "chmod u+x" does. Null when it cannot. */
export function changeMode(mode: string, change: string): string | null {
  if (/^[0-7]{3,4}$/.test(change)) {
    return fromDigits(mode, change);
  }
  let bits: string | null = mode;
  for (const part of change.split(',')) {
    bits = bits === null ? null : applySymbols(bits, part);
  }
  return bits;
}

const LETTERS = ['r', 'w', 'x'];
const PLACES: Readonly<Record<string, number>> = { u: 1, g: 4, o: 7 };

function fromDigits(mode: string, digits: string): string | null {
  const plain = digits.slice(-3);
  // The fourth digit, for set-user and sticky, was not recorded.
  if (digits.length === 4 && !digits.startsWith('0')) {
    return null;
  }
  const bits = [...plain].map((digit) =>
    LETTERS.map((letter, index) => ((Number(digit) >> (2 - index)) & 1 ? letter : '-')).join(''),
  );
  return `${mode.charAt(0)}${bits.join('')}`;
}

/** "u+w", "g-r", "+x" or "a=r" */
function applySymbols(mode: string, part: string): string | null {
  const [, typedWho = '', sign = '', letters = ''] = /^([ugoa]*)([-+=])([rwx]*)$/.exec(part) ?? [];
  if (sign === '' || /[sStT]/.test(mode)) {
    return null;
  }
  const who = typedWho === '' || typedWho.includes('a') ? 'ugo' : typedWho;
  const bits = [...mode];
  for (const person of who) {
    LETTERS.forEach((letter, index) => {
      const place = (PLACES[person] ?? 0) + index;
      if (letters.includes(letter)) {
        bits[place] = sign === '-' ? '-' : letter;
      } else if (sign === '=') {
        bits[place] = '-';
      }
    });
  }
  return bits.join('');
}
