# 02. Requirements: software and packages

Everything to install, at exact versions. These versions were current on 27 December 2026 and were tested together on Node.js 24.24: a small sample project using the config files below passed formatting, linting, type checking, unit tests and a production build. Playwright's own browsers were not part of that test.

## 1. Tools on your computer

| Tool | Version | Notes |
|---|---|---|
| Node.js | 24 LTS (24.16 or newer), or 22.23.4 or newer | Astro 7 refuses anything older |
| npm | Comes with Node.js | The only package manager this project uses |
| Git | Any recent version | |
| VS Code | Any recent version | Extensions are listed in section 6 |
| Real Docker | Optional | Only for recording new output, see [real-output](real-output/README.md) |

**Or install nothing.** GitHub Codespaces runs the project on a computer at GitHub, with everything above already there. On the repository page choose Code, then Codespaces, then "New with options", and pick 4 cores. The settings are in `.devcontainer/devcontainer.json`. Only Chromium is installed for the browser tests, so name it: `npm run test:e2e -- --project=chromium`. Push often, because work that was never pushed is lost when a codespace is deleted.

## 2. Install commands

Run these in order in an empty project folder. `--save-exact` keeps everyone on the same versions.

```bash
npm init -y

npm install --save-exact \
  astro@7.5.3 @astrojs/mdx@8.2.1 @astrojs/react@7.1.11 @astrojs/sitemap@3.7.8 \
  react@19.3.1 react-dom@19.3.1 \
  tailwindcss@4.3.5 @tailwindcss/vite@4.3.5 \
  @xterm/xterm@6.0.0 @xterm/addon-fit@0.11.0 \
  motion@15.0.3 zustand@5.1.1 immer@11.2.26 yaml@2.9.1 \
  codemirror@6.0.2 @codemirror/state@6.7.6 @codemirror/view@6.44.5 \
  @codemirror/language@6.13.1 @codemirror/lang-yaml@6.1.4 \
  @codemirror/legacy-modes@6.5.5 @lezer/highlight@1.2.5 \
  lucide-react@1.96.0 clsx@2.1.1 \
  @fontsource-variable/inter@6.0.1 @fontsource-variable/jetbrains-mono@6.0.1

npm install --save-dev --save-exact \
  typescript@6.0.3 @astrojs/check@0.9.12 \
  @types/node@22.20.8 @types/react@19.3.4 @types/react-dom@19.3.0 \
  vitest@5.1.2 @vitest/coverage-v8@5.1.2 jsdom@31.3.0 \
  @testing-library/react@16.3.3 @testing-library/dom@10.4.2 \
  @testing-library/user-event@14.6.15 @testing-library/jest-dom@8.0.0 \
  @playwright/test@1.66.1 @axe-core/playwright@4.14.1 \
  eslint@10.17.0 @eslint/js@10.0.1 typescript-eslint@8.77.0 \
  eslint-plugin-astro@3.2.3 eslint-plugin-react-hooks@7.1.1 \
  eslint-plugin-jsx-a11y-x@0.2.1 eslint-config-prettier@10.2.0 globals@17.15.1 \
  prettier@3.10.3 prettier-plugin-astro@1.1.2 prettier-plugin-tailwindcss@0.8.1 \
  pagefind@1.6.0

npx playwright install
```

### Two versions that must not be "upgraded"

- **TypeScript stays on 6.0.x.** TypeScript 7 is out, but `typescript-eslint` 8.77 accepts only versions below 6.1 and `@astrojs/check` accepts only 5 or 6. Move to 7 when both support it.
- **Use `eslint-plugin-jsx-a11y-x`, not `eslint-plugin-jsx-a11y`.** The original does not accept ESLint 10, which `eslint-plugin-astro` 3 requires.

### About the security warnings after installing

On 27 December 2026, `npm audit` reports 7 warnings (5 moderate, 2 high). All come from `css-what` and `domutils`, which Astro uses through its SVG optimiser while building. They do not reach the student's browser, and the site only processes our own files. **Do not run `npm audit fix --force`**: it can replace Astro with an incompatible version. Update Astro when it ships the fix.

## 3. What each runtime package is for

| Package | Used for | Where |
|---|---|---|
| `astro` | Builds the static site and lesson pages | `src/pages`, `src/layouts` |
| `@astrojs/mdx` | Lets lessons contain components | `src/content/lessons` |
| `@astrojs/react` | Runs the interactive workspace | Workspace island |
| `@astrojs/sitemap` | Search engine sitemap | Build only |
| `react`, `react-dom` | Shell, machine view, editor and lab panels | `src/features` |
| `tailwindcss`, `@tailwindcss/vite` | Styling from the design tokens | `src/styles` |
| `@xterm/xterm`, `@xterm/addon-fit` | Terminal display and resizing | `src/features/terminal` |
| `motion` | Animates the SVG machine view | `src/features/visualizer` |
| `zustand` | Shared state between shell, view and labs | `src/stores` |
| `immer` | Readable updates to the simulated machine | `src/engine/state` |
| `yaml` | Reads `compose.yaml` with line numbers for errors | `src/engine/compose` |
| `codemirror`, `@codemirror/*`, `@lezer/highlight` | File editor for Dockerfiles and Compose files | `src/features/editor` |
| `lucide-react` | Icons | UI components |
| `clsx` | Conditional class names | UI components |
| `@fontsource-variable/*` | Fonts served from our own site | `src/styles/global.css` |

`zod` is not installed separately. Astro includes it and exports it as `astro/zod`.

### Deliberately not used

| Not used | Why |
|---|---|
| A component library | The sharp look is specific, and the site needs about twelve small components |
| A router or state sync library | Astro handles pages; one store handles state |
| Three.js or canvas | SVG is easier to read, test and make accessible |
| Monaco editor | Several times heavier than CodeMirror for small files |
| Analytics | Nothing leaves the student's browser |

**Rule:** do not add a package without writing down why in [14-decisions.md](14-decisions.md).

## 4. package.json essentials

Merge these fields into the generated `package.json`.

```json title="package.partial.json"
{
  "name": "hull",
  "private": true,
  "type": "module",
  "engines": { "node": ">=22.23.4" },
  "scripts": {
    "dev": "astro dev",
    "build": "astro build && pagefind --site dist && npm run check:size",
    "preview": "astro preview",
    "check:size": "node scripts/check-page-size.ts",
    "typecheck": "astro check && tsc --noEmit",
    "lint": "eslint . --max-warnings 0",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "test:e2e": "playwright test",
    "verify": "npm run format:check && npm run lint && npm run typecheck && npm run test && npm run build"
  }
}
```

## 5. Configuration files

Copy each block to the path in its title.

```text title=".nvmrc"
24
```

```js title="astro.config.mjs"
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Replace with the real address before the first deployment.
  site: 'https://hull.example.com',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [react(), mdx(), sitemap()],
  markdown: {
    // Code colors come from the --astro-code-* tokens in src/styles/tokens.css.
    shikiConfig: { theme: 'css-variables' },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
```

```json title="tsconfig.json"
{
  "extends": "astro/tsconfigs/strictest",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist", "coverage", "playwright-report", "test-results"],
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "react",
    "exactOptionalPropertyTypes": false,
    "types": ["node", "vitest/globals", "@testing-library/jest-dom"],
    "paths": { "@/*": ["./src/*"] }
  }
}
```

```js title="eslint.config.js"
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
```

```js title="prettier.config.js"
/** @type {import('prettier').Config} */
export default {
  singleQuote: true,
  printWidth: 100,
  plugins: ['prettier-plugin-astro', 'prettier-plugin-tailwindcss'],
  tailwindStylesheet: './src/styles/global.css',
  overrides: [{ files: '*.astro', options: { parser: 'astro' } }],
};
```

```text title=".prettierignore"
dist
.astro
coverage
playwright-report
test-results
package-lock.json
docs
CLAUDE.md
README.md
# Prettier splits a paragraph where a line starts with <Term>.
src/content/lessons
```

```ts title="vitest.config.ts"
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const alias = { '@': fileURLToPath(new URL('./src', import.meta.url)) };

export default defineConfig({
  test: {
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      include: ['src/engine/**/*.ts'],
      exclude: ['src/engine/**/*.test.ts', 'src/engine/types/**'],
      thresholds: { lines: 90 },
    },
    projects: [
      {
        resolve: { alias },
        test: {
          name: 'engine',
          globals: true,
          environment: 'node',
          include: ['src/{config,content,engine,labs,lib}/**/*.test.ts', 'scripts/**/*.test.ts'],
        },
      },
      {
        resolve: { alias },
        test: {
          name: 'ui',
          globals: true,
          environment: 'jsdom',
          setupFiles: ['./tests/setup-ui.ts'],
          include: ['src/{features,components,stores}/**/*.test.{ts,tsx}'],
        },
      },
    ],
  },
});
```

```ts title="tests/setup-ui.ts"
import * as matchers from '@testing-library/jest-dom/matchers';
import type {} from '@testing-library/jest-dom/vitest';

// "expect" is the global one on purpose. VS Code opens folders as "c:\", and on Windows an import
// from "vitest" then loads a second copy from "C:\", which the tests do not use.
expect.extend(matchers);
```

```ts title="playwright.config.ts"
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  // One exact address: "localhost" can mean two, and Firefox sometimes tried the wrong one.
  use: { baseURL: 'http://127.0.0.1:4321', trace: 'on-first-retry' },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1',
    url: 'http://127.0.0.1:4321',
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
```

```text title=".gitignore"
node_modules
dist
.astro
coverage
playwright-report
test-results
.env
.DS_Store
```

## 6. VS Code

```json title=".vscode/extensions.json"
{
  "recommendations": [
    "astro-build.astro-vscode",
    "unifiedjs.vscode-mdx",
    "bradlc.vscode-tailwindcss",
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "vitest.explorer",
    "ms-playwright.playwright",
    "bierner.markdown-mermaid"
  ]
}
```

`bierner.markdown-mermaid` draws the diagrams in these documents inside the Markdown preview.

```json title=".vscode/settings.json"
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": { "source.fixAll.eslint": "explicit" },
  "typescript.tsdk": "node_modules/typescript/lib",
  "files.associations": { "*.css": "tailwindcss" }
}
```

## 7. Astro 7 points that differ from older tutorials

- Collections are defined in `src/content.config.ts` with a loader, and `z` comes from `astro/zod`.
- The default Markdown processor no longer runs remark or rehype plugins. This project does not need any. If one is ever required, install `@astrojs/markdown-remark` first.
- Unclosed HTML tags in `.astro` files fail the build.
- Spaces between inline elements on separate lines can disappear. Write `{" "}` where the space matters.
- Do not create `src/fetch.ts`. Astro reserves that name.
