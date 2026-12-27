import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import astro from 'eslint-plugin-astro';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Builds a rule that stops files in one layer from importing another. */
function forbidImports(patterns, message) {
  return {
    'no-restricted-imports': ['error', { patterns: [{ group: patterns, message }] }],
  };
}

export default defineConfig(
  globalIgnores(['dist', '.astro', 'coverage', 'playwright-report', 'test-results']),
  js.configs.recommended,
  tseslint.configs.strict,
  tseslint.configs.stylistic,
  astro.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      'no-console': 'error',
      eqeqeq: 'error',
      curly: 'error',
      'no-nested-ternary': 'error',
      'max-depth': ['error', 3],
      complexity: ['error', 12],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'off',
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: true },
      ],
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  {
    files: ['src/**/*.tsx'],
    plugins: { 'jsx-a11y-x': jsxA11y, 'react-hooks': reactHooks },
    rules: { ...jsxA11y.configs.recommended.rules, ...reactHooks.configs.recommended.rules },
  },
  {
    files: ['src/engine/**/*.ts'],
    rules: forbidImports(
      [
        'react*',
        'motion*',
        'zustand*',
        '@xterm/*',
        'astro*',
        '@/features/*',
        '@/stores/*',
        '@/components/*',
      ],
      'The engine is plain TypeScript. It must not know about the user interface.',
    ),
  },
  {
    files: ['src/stores/**/*.ts'],
    rules: forbidImports(
      ['@/features/*', '@/components/*'],
      'Stores must not import user interface code.',
    ),
  },
  {
    files: ['src/components/**/*.{ts,tsx}'],
    rules: forbidImports(
      ['@/engine', '@/engine/*', '@/stores/*', '@/features/*'],
      'Shared components receive everything through props.',
    ),
  },
  prettier,
);
