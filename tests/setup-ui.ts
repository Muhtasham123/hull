import * as matchers from '@testing-library/jest-dom/matchers';
import type {} from '@testing-library/jest-dom/vitest';

// "expect" is the global one on purpose. VS Code opens folders as "c:\", and on Windows an import
// from "vitest" then loads a second copy from "C:\", which the tests do not use.
expect.extend(matchers);
