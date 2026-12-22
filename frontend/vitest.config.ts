import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: [path.resolve(__dirname, './src/test/setup.ts')],
    // This exact suite uses node:test and is executed by npm test and npm run i18n:merge.
    exclude: ['node_modules', 'playwright_E2E/**', '.next/**', 'scripts/check_locale_merge.test.mjs'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'vitest-axe': path.resolve(__dirname, './src/test/vitest-axe.ts'),
    },
  },
});
