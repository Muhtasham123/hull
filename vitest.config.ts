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
          // The engine keeps nothing between calls, so its tests can share one worker. A new
          // one for each file took most of the time of the whole run.
          isolate: false,
          setupFiles: ['./tests/setup-engine-data.ts'],
          include: ['src/{config,content,engine,labs,lib}/**/*.test.ts', 'scripts/**/*.test.ts'],
        },
      },
      {
        resolve: { alias },
        test: {
          name: 'ui',
          globals: true,
          environment: 'jsdom',
          setupFiles: ['./tests/setup-ui.ts', './tests/setup-engine-data.ts'],
          include: ['src/{features,components,stores}/**/*.test.{ts,tsx}'],
        },
      },
    ],
  },
});
