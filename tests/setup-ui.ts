import * as matchers from '@testing-library/jest-dom/matchers';
import type {} from '@testing-library/jest-dom/vitest';
import { beforeEach, expect } from 'vitest';

expect.extend(matchers);

// On a busy computer some files ran their tests without the matchers, although the line above
// had run. The cause is not known. Adding them again before each test is harmless.
beforeEach(() => {
  expect.extend(matchers);
});
