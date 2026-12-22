// RESPONSIBILITY: Runs only Batch 01 role-entry and recovery regressions against a real authenticated host.
import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL;
const storageState = process.env.E2E_STORAGE_STATE;

if (!baseURL || !storageState) {
  throw new Error('Batch 01 requires E2E_BASE_URL and a real E2E_STORAGE_STATE file. No demo session is generated.');
}

export default defineConfig({
  testDir: '.',
  testMatch: 'superadmin_layout/superadmin_platform_shell_layout_e2e.spec.ts',
  grep: /role entry redirects|unmatched role route/,
  forbidOnly: true,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    storageState,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
});
