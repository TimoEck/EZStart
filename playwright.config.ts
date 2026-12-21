import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests: the main flows in a real browser, against the production build.
 * Run with `npm run test:e2e` (see README). Files: e2e/*.e2e.ts, so Vitest skips them.
 */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    locale: 'de-DE',
    // The offline cache would keep files between tests; each test starts fresh anyway.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
      grepInvert: /@mobile|@iphone/,
    },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
    // Safari's engine, for the few things that behave differently there.
    { name: 'iphone', use: { ...devices['iPhone 15'] }, grep: /@iphone/ },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
