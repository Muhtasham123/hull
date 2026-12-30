import * as matchers from '@testing-library/jest-dom/matchers';
import type {} from '@testing-library/jest-dom/vitest';
import { expect } from 'vitest';

// Added here, for each test file, instead of by importing "jest-dom/vitest": on a busy
// computer that import left some files without the matchers.
expect.extend(matchers);
